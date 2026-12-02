import SwiftUI
import Security

struct Credentials: Codable {
    let origin: URL
    let token: String
}

enum CredentialStore {
    static let service = "app.lella.watch"
    static func load() -> Credentials? {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service, kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return try? JSONDecoder().decode(Credentials.self, from: data)
    }
    static func save(_ credentials: Credentials) throws {
        clear()
        let data = try JSONEncoder().encode(credentials)
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service, kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        guard SecItemAdd(query as CFDictionary, nil) == errSecSuccess else {
            throw ClientError.message("Impossibile salvare il collegamento.")
        }
    }
    static func clear() {
        SecItemDelete([kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service] as CFDictionary)
    }
}

enum ClientError: LocalizedError {
    case message(String)
    var errorDescription: String? { switch self { case .message(let text): return text } }
}
struct ServerReply: Decodable { let token: String?; let text: String?; let error: String? }
struct PairRequest: Encodable { let action = "redeem"; let code: String }
struct ChatRequest: Encodable { let id: String; let text: String }

@MainActor @Observable final class WatchModel {
    var credentials = CredentialStore.load()
    var busy = false
    var answer = ""
    var error = ""
    private let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 190
        config.timeoutIntervalForResource = 200
        config.httpShouldSetCookies = false
        return URLSession(configuration: config)
    }()
    func request<Body: Encodable>(origin: URL, path: String, body: Body, token: String? = nil) async throws -> ServerReply {
        let destination = origin.appending(path: path)
        var request = URLRequest(url: destination)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token { request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization") }
        request.httpBody = try JSONEncoder().encode(body)
        let (data, response) = try await session.data(for: request)
        let reply = try JSONDecoder().decode(ServerReply.self, from: data)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw ClientError.message(reply.error ?? "Richiesta non riuscita. Riprova.")
        }
        return reply
    }
    func pair(address: String, code: String) async {
        guard !busy else { return }
        error = ""
        guard let url = URL(string: address.trimmingCharacters(in: .whitespacesAndNewlines)),
              url.scheme == "https", url.host != nil, url.user == nil, url.password == nil,
              url.query == nil, url.fragment == nil, url.path.isEmpty || url.path == "/",
              code.count == 8, code.allSatisfy(\.isNumber) else {
            error = "Inserisci l’indirizzo HTTPS di Lella e il codice di 8 cifre."
            return
        }
        busy = true
        defer { busy = false }
        do {
            let reply = try await request(origin: url, path: "api/watch/pair", body: PairRequest(code: code))
            guard let token = reply.token else { throw ClientError.message("Codice non valido.") }
            let saved = Credentials(origin: url, token: token)
            try CredentialStore.save(saved)
            credentials = saved
        } catch { self.error = error.localizedDescription }
    }
    func send(_ text: String) async {
        guard !busy, let credentials else { return }
        busy = true
        error = ""
        defer { busy = false }
        do {
            let result = try await request(origin: credentials.origin, path: "api/watch/chat",
                body: ChatRequest(id: UUID().uuidString, text: text), token: credentials.token)
            answer = result.text ?? "Apri Lella sul telefono per continuare."
        } catch { self.error = error.localizedDescription }
    }
    func removeLocalPairing() { CredentialStore.clear(); credentials = nil; answer = "" }
}

struct WatchHome: View {
    @State private var model = WatchModel()
    @State private var address = ""
    @State private var code = ""
    @State private var message = ""
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    if model.credentials == nil {
                        Text("Collega il tuo account").font(.headline)
                        Text("In Lella: Impostazioni → Account collegati → Apple Watch.").font(.footnote)
                        TextField("Indirizzo HTTPS", text: $address).textContentType(.URL)
                        TextField("Codice di 8 cifre", text: $code)
                        Button("Collega") { Task { await model.pair(address: address, code: code) } }
                            .disabled(model.busy)
                    } else {
                        TextField("Scrivi o detta a Lella", text: $message)
                        Button("Invia richiesta", systemImage: "arrow.up") {
                            let text = message.trimmingCharacters(in: .whitespacesAndNewlines)
                            Task { await model.send(text) }
                        }.disabled(model.busy || message.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || message.count > 2000)
                        if !model.answer.isEmpty { Text(model.answer) }
                        Text("Per accessi e approvazioni, continua su Lella dal telefono.").font(.footnote)
                        Button("Rimuovi da questo Watch", role: .destructive) { model.removeLocalPairing() }
                            .disabled(model.busy)
                    }
                    if model.busy { Text("Lella sta lavorando…").accessibilityLabel("Richiesta in corso") }
                    if !model.error.isEmpty { Text(model.error).foregroundStyle(.orange) }
                }.padding(.horizontal, 4)
            }.navigationTitle("lella.").tint(.purple)
        }
    }
}
@main struct LellaApp: App { var body: some Scene { WindowGroup { WatchHome() } } }
