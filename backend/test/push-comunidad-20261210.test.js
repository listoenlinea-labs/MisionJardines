'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const t=require('../src/services/web-push-transporte.service');
const {mensaje}=require('../src/services/push-comunidad.service');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const b64=b=>b.toString('base64url');
function keys(){const e=crypto.createECDH('prime256v1');e.generateKeys();return e;}
function sub(e,auth=crypto.randomBytes(16)){return {endpoint:'https://fcm.googleapis.com/fcm/send/example',keys:{p256dh:b64(e.getPublicKey()),auth:b64(auth)}};}
test('solo destinos push HTTPS admitidos, no SSRF ni claves malformadas',()=>{
 const s=sub(keys());assert.deepEqual(t.validarSuscripcion(s),s);
 for(const endpoint of ['https://localhost/a','http://fcm.googleapis.com/a','https://fcm.googleapis.com.evil.test/a','https://push.apple.com.evil.test/a','https://fcm.googleapis.com:444/a','https://user@fcm.googleapis.com/a','https://127.0.0.1/a'])
  assert.throws(()=>t.validarSuscripcion({...s,endpoint}));
 assert.doesNotThrow(()=>t.endpointValido('https://web.push.apple.com/Qabc'));
 assert.throws(()=>t.validarSuscripcion({...s,keys:{...s.keys,auth:'invalid'}}));
});
test('cifrado RFC8291 descifrable por el destinatario, cabecera y delimitador',()=>{
 const ua=keys(),s=sub(ua),payload='Hola, Misión Jardines',data=t.cifrar(s,payload);
 const salt=data.subarray(0,16);assert.equal(data.readUInt32BE(16),4096);assert.equal(data[20],65);
 const pub=data.subarray(21,86),encrypted=data.subarray(86),secret=ua.computeSecret(pub);
 const hk=(a,b,c,n)=>Buffer.from(crypto.hkdfSync('sha256',a,b,c,n));
 const ikm=hk(secret,Buffer.from(s.keys.auth,'base64url'),Buffer.concat([Buffer.from('WebPush: info\0'),ua.getPublicKey(),pub]),32);
 const key=hk(ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16);
 const nonce=hk(ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12);
 const d=crypto.createDecipheriv('aes-128-gcm',key,nonce);d.setAuthTag(encrypted.subarray(-16));
 const clear=Buffer.concat([d.update(encrypted.subarray(0,-16)),d.final()]);
 assert.equal(clear.at(-1),2);assert.equal(clear.subarray(0,-1).toString(),payload);
});
test('VAPID ES256 firma válida para origen del proveedor, sin exponer clave privada',()=>{
 const e=keys(),pub=e.getPublicKey(),priv=Buffer.concat([Buffer.alloc(32-e.getPrivateKey().length),e.getPrivateKey()]);
 const c=t.configuracion({MJ_PUSH_PUBLIC_KEY:b64(pub),MJ_PUSH_PRIVATE_KEY:b64(priv),MJ_PUSH_SUBJECT:'mailto:test@example.com'});
 const result=t.autorizacion(new URL('https://web.push.apple.com/token'),c,1700000000000);
 const [,jwt]=/^vapid t=([^,]+), k=/.exec(result);
 const [h,p,s]=jwt.split('.');
 const claims=JSON.parse(Buffer.from(p,'base64url'));assert.equal(claims.aud,'https://web.push.apple.com');assert.equal(claims.exp,1700003600);
 const key=crypto.createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:b64(pub.subarray(1,33)),y:b64(pub.subarray(33))}});
 assert.equal(crypto.verify('sha256',Buffer.from(h+'.'+p),{key,dsaEncoding:'ieee-p1363'},Buffer.from(s,'base64url')),true);
});
test('notificación comunitaria y destino limitado a avisos/calendario',()=>{
 assert.equal(mensaje('aviso',1,'Agua').page,'anuncios.html');
 const e=mensaje('evento',2,'Asamblea','2026-12-13 10:00');assert.equal(e.page,'calendario.html');assert.match(e.body,/Asamblea/);
 assert.throws(()=>mensaje('pago',1,'Privado'));
});
test('service worker muestra notificación con app cerrada y no intercepta fetch',async()=>{
 const handlers={},shown=[];const self={registration:{scope:'https://example.com/MisionJardines/',showNotification:async(...args)=>shown.push(args)},addEventListener:(name,fn)=>handlers[name]=fn};
 vm.runInNewContext(read('docs/push-sw.js'),{self,URL});
 let work;handlers.push({data:{json:()=>mensaje('aviso',5,'Aviso de agua')},waitUntil:p=>work=p});await work;
 assert.equal(shown[0][1].body,'Aviso de agua');assert.match(shown[0][1].data.url,/app.html\?page=anuncios.html$/);assert.equal(handlers.fetch,undefined);
});
test('publicación después de persistir; roles existentes y permiso por gesto',()=>{
 const avisos=read('backend/src/routes/avisos.routes.js'),eventos=read('backend/src/controllers/eventos.controller.js');
 assert.ok(avisos.indexOf('Aviso.create')<avisos.indexOf(".publicar('aviso'"));
 assert.ok(eventos.indexOf('Evento.create')<eventos.indexOf(".publicar('evento'"));
 assert.match(read('backend/src/routes/eventos.routes.js'),/autorizarRoles\('SUPER_ADMIN', 'ADMINISTRADOR'\)/);
 assert.match(read('docs/assets/js/push-comunidad.js'),/Notification\.requestPermission\(\)/);
 assert.match(read('backend/src/middlewares/auth.middleware.js'),/'eventos', 'push'/);
 assert.match(read('backend/src/services/zkteco-direct.service.js'),/async function setCardBlocked/);
});
