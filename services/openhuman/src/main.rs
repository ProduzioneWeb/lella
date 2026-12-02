//! A bounded observation-to-action adapter. Lella, not this process, executes actions.
use anyhow::{bail, Context};
use base64::Engine;
use openhuman_embed::{AgentDefinitionSpec, AgentSpec, HostAttachment, Provider, Runtime,
    RuntimeConfig, ToolScopeSpec, Workspace};
use serde_json::{json, Value};
use tokio::io::{AsyncBufReadExt, BufReader};

fn main() -> anyhow::Result<()> {
    tokio::runtime::Builder::new_multi_thread().enable_all()
        .thread_stack_size(openhuman_embed::process::AGENT_WORKER_STACK_BYTES)
        .max_blocking_threads(openhuman_embed::process::MAX_BLOCKING_THREADS)
        .build()?.block_on(run())
}
async fn run() -> anyhow::Result<()> {
    openhuman_embed::process::init_master_key()?;
    let mut line = String::new();
    BufReader::new(tokio::io::stdin()).read_line(&mut line).await?;
    if line.len() > 12_000_000 { bail!("request too large"); }
    let request: Value = serde_json::from_str(&line)?;
    let gateway = std::env::var("LELLA_OPENHUMAN_GATEWAY")?;
    let token = std::env::var("LELLA_OPENHUMAN_TOKEN")?;
    let model = std::env::var("LELLA_OPENHUMAN_MODEL")?;
    let mut config = RuntimeConfig::default();
    config.local_ai.runtime_enabled = false;
    config.memory.conversations.enabled = false;
    config.agent.session_dual_write = false;
    config.agent.session_shadow_reads = false;
    let runtime = Runtime::builder().config(config).workspace(Workspace::Ephemeral)
        .provider(Provider::openai_compatible(gateway, token).model(model)).build().await?;
    let schema = request["schema"].clone();
    let prompt = request["system"].as_str().context("system missing")?;
    let agent = runtime.agent(AgentSpec::new("lella-browser-decision").definition(
        AgentDefinitionSpec::new().bare_prompt(format!("{prompt}\nReturn exactly one proposed browser action as JSON. You cannot execute actions; Lella validates and executes them."))
            .tools(ToolScopeSpec::HostOnly)))?;
    let mut text = String::new();
    let mut attachments = vec![];
    for message in request["messages"].as_array().context("messages missing")? {
        text.push_str(message["role"].as_str().unwrap_or("user"));
        text.push_str(": ");
        if let Some(content) = message["content"].as_str() { text.push_str(content); }
        else if let Some(blocks) = message["content"].as_array() {
            for block in blocks {
                if block["type"] == "image" {
                    let mime = block["source"]["media_type"].as_str().context("image type")?;
                    if mime != "image/jpeg" && mime != "image/png" { bail!("unsupported image"); }
                    let bytes = base64::engine::general_purpose::STANDARD.decode(
                        block["source"]["data"].as_str().context("image data")?)?;
                    attachments.push(HostAttachment::new(bytes, mime));
                } else { text.push_str(&serde_json::to_string(block)?); }
            }
        }
        text.push('\n');
    }
    let outcome = agent.turn(text).attachments(attachments)
        .response_format(openhuman_embed::complete::ResponseFormat::JsonSchema {
            name: "browser_action".into(), schema,
        }).structured_retries(0).max_tokens(request["max_tokens"].as_u64().unwrap_or(1800).min(1800) as u32)
        .send().await?;
    if outcome.finish_reason.as_deref() != Some("stop") { bail!("incomplete decision"); }
    let action = outcome.structured.context("missing structured action")?;
    println!("{}", json!({"protocol":1,"action":action}));
    Ok(())
}
