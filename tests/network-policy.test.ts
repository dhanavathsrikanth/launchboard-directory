import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicAddress} from '../lib/network-policy';

test('accepts screenshotapi.tech native and DNS64 answers',()=>{
  for(const address of ['64.29.17.65','216.198.79.65','64:ff9b::d8c6:4f41','64:ff9b::401d:1141','0064:ff9b:0:0:0:0:d8c6:4f41']) assert.equal(publicAddress(address),true,address);
});
test('checks embedded IPv4 in mapped addresses',()=>{
  for(const address of ['::ffff:64.29.17.65','::ffff:401d:1141']) assert.equal(publicAddress(address),true,address);
});
test('keeps private IPv4 blocked through DNS64 and mapped addresses',()=>{
  for(const address of ['10.0.0.1','127.0.0.1','169.254.169.254','172.16.0.1','192.168.1.1','100.64.0.1','64:ff9b::a00:1','64:ff9b::7f00:1','64:ff9b::a9fe:a9fe','64:ff9b::c0a8:101','::ffff:127.0.0.1','::ffff:a9fe:a9fe']) assert.equal(publicAddress(address),false,address);
});
test('keeps private, unspecified, and documentation IPv6 blocked',()=>{
  for(const address of ['::','::1','fe80::1','fd00::1','2001:db8::1','2001:0db8::1','64:ff9b:1::1','not-an-address']) assert.equal(publicAddress(address),false,address);
});
test('accepts ordinary public IPv6',()=>assert.equal(publicAddress('2606:4700:4700::1111'),true));
