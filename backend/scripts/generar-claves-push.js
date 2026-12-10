'use strict';
// Run once in trusted environment; never commit or expose the private key.
const crypto=require('node:crypto');
const key=crypto.createECDH('prime256v1');key.generateKeys();
const raw=key.getPrivateKey();const priv=Buffer.concat([Buffer.alloc(32-raw.length),raw]);
console.log('MJ_PUSH_PUBLIC_KEY='+key.getPublicKey().toString('base64url'));
console.log('MJ_PUSH_PRIVATE_KEY='+priv.toString('base64url'));
