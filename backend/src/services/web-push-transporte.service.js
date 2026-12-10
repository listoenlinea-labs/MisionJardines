'use strict';
// RFC 8291 (aes128gcm) + RFC 8292 (VAPID), using Node's standard crypto.
// Only well-known browser push providers are allowed; never follow redirects.
const crypto=require('node:crypto');
const b64=b=>Buffer.from(b).toString('base64url');
const decode=(s,n)=>{
 if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s)||s.length>1000)throw Error('Clave push inválida');
 const b=Buffer.from(s,'base64url');if(b.length!==n||b64(b)!==s)throw Error('Clave push inválida');return b;
};
function endpointValido(value){
 if(typeof value!=='string'||value.length>2048)throw Error('Endpoint push inválido');
 const u=new URL(value),host=u.hostname;
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!u.pathname||u.pathname==='/'||
 !(host==='fcm.googleapis.com'||host==='updates.push.services.mozilla.com'||host==='push.services.mozilla.com'||host.endsWith('.push.apple.com')))
  throw Error('Proveedor push no admitido');
 return u;
}
function validarSuscripcion(data){
 const endpoint=endpointValido(data?.endpoint).href;
 const p256dh=decode(data?.keys?.p256dh,65),auth=decode(data?.keys?.auth,16);
 if(p256dh[0]!==4)throw Error('Clave push inválida');
 crypto.ECDH.convertKey(p256dh,'prime256v1');
 return {endpoint,keys:{p256dh:b64(p256dh),auth:b64(auth)}};
}
function configuracion(env=process.env){
 const pub=decode(env.MJ_PUSH_PUBLIC_KEY,65),priv=decode(env.MJ_PUSH_PRIVATE_KEY,32);
 const e=crypto.createECDH('prime256v1');e.setPrivateKey(priv);
 if(!e.getPublicKey().equals(pub))throw Error('Par VAPID incorrecto');
 const sub=String(env.MJ_PUSH_SUBJECT||'');
 if(!/^mailto:[^\s@]+@[^\s@]+$/.test(sub)&&!/^https:\/\/[^\s]+$/.test(sub))throw Error('Configura MJ_PUSH_SUBJECT');
 return {pub,priv,sub,publicKey:b64(pub)};
}
function cifrar(suscripcion,payload,{salt=crypto.randomBytes(16),server=crypto.createECDH('prime256v1')}={}){
 const ua=decode(suscripcion.keys.p256dh,65),auth=decode(suscripcion.keys.auth,16);
 if(!server.getPrivateKey)throw Error('ECDH inválido');
 let pub;try{pub=server.getPublicKey();}catch{pub=server.generateKeys();}
 const secret=server.computeSecret(ua);
 const hkdf=(ikm,s,info,n)=>Buffer.from(crypto.hkdfSync('sha256',ikm,s,info,n));
 const ikm=hkdf(secret,auth,Buffer.concat([Buffer.from('WebPush: info\0'),ua,pub]),32);
 const cek=hkdf(ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16);
 const nonce=hkdf(ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12);
 const plain=Buffer.concat([Buffer.from(payload),Buffer.from([2])]);
 if(plain.length+16>3993)throw Error('Notificación demasiado grande');
 const cipher=crypto.createCipheriv('aes-128-gcm',cek,nonce);
 const rs=Buffer.alloc(4);rs.writeUInt32BE(4096);
 return Buffer.concat([salt,rs,Buffer.from([pub.length]),pub,cipher.update(plain),cipher.final(),cipher.getAuthTag()]);
}
function autorizacion(u,c,now=Date.now()){
 const header=b64(JSON.stringify({typ:'JWT',alg:'ES256'}));
 const claims=b64(JSON.stringify({aud:u.origin,exp:Math.floor(now/1000)+3600,sub:c.sub}));
 const input=header+'.'+claims;
 const key=crypto.createPrivateKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:b64(c.pub.subarray(1,33)),y:b64(c.pub.subarray(33)),d:b64(c.priv)}});
 const signature=crypto.sign('sha256',Buffer.from(input),{key,dsaEncoding:'ieee-p1363'});
 return 'vapid t='+input+'.'+b64(signature)+', k='+c.publicKey;
}
async function enviar(suscripcion,payload,c=configuracion()){
 const s=validarSuscripcion(suscripcion),u=endpointValido(s.endpoint);
 const body=cifrar(s,JSON.stringify(payload));
 const response=await fetch(u,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
  headers:{Authorization:autorizacion(u,c),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'86400',Urgency:'normal'},body});
 await response.body?.cancel();
 return response.status;
}
module.exports={endpointValido,validarSuscripcion,configuracion,cifrar,autorizacion,enviar};
