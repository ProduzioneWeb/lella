import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';import {moduleLoader} from './server-module-loader.mjs';
const api=moduleLoader()('lib/link-preview.ts');
test('preview metadata supports either attribute order, relative URLs and escaped query strings',()=>{assert.equal(api.previewImage('<meta content="/cover.png?a=1&amp;b=2" property="og:image">','https://example.com/docs'),'https://example.com/cover.png?a=1&b=2');assert.equal(api.previewImage("<meta name='twitter:image' content='https://cdn.example/photo.jpg'>",'https://example.com'),'https://cdn.example/photo.jpg');});
test('missing or executable preview metadata has no image',()=>{for(const html of ['<html>No image</html>','<meta property="og:image" content="javascript:alert(1)">','<meta property="og:image" content="https://user:password@example.com/image">'])assert.equal(api.previewImage(html,'https://example.com'),undefined);});
for(const ip of ['127.0.0.1','10.0.1.1','169.254.169.254','192.168.1.1','172.16.0.1','0.0.0.0','224.0.0.1'])test('preview refuses private or non-unicast address '+ip,async()=>{const load=moduleLoader();const dns=await import('node:dns/promises');const original=dns.default.lookup;dns.default.lookup=async()=>[{address:ip,family:4}];try{await assert.rejects(load('lib/link-preview.ts').readLinkPreview('https://example.com'),/Private preview/);}finally{dns.default.lookup=original;}});
test('preview refuses unsafe protocol and port before DNS',async()=>{for(const url of ['file:///etc/passwd','https://example.com:444/image','https://user:secret@example.com'])await assert.rejects(api.readLinkPreview(url),/Invalid preview/);});
test('malformed redirect falls back through rejection instead of escaping the request callback',async()=>{
 const dns=(await import('node:dns/promises')).default,https=(await import('node:https')).default,{EventEmitter}=await import('node:events');
 const originalLookup=dns.lookup,originalRequest=https.request;
 dns.lookup=async()=>[{address:'93.184.216.34',family:4}];
 https.request=(_url,_options,respond)=>{const req=new EventEmitter();req.setTimeout=()=>req;req.destroy=error=>{req.emit('error',error);req.emit('close');};req.end=()=>queueMicrotask(()=>{respond({statusCode:302,headers:{location:'http://['},resume(){}});req.emit('close');});return req;};
 try{await assert.rejects(moduleLoader()('lib/link-preview.ts').readLinkPreview('https://example.com'),/Invalid URL/);}finally{dns.lookup=originalLookup;https.request=originalRequest;}
});
