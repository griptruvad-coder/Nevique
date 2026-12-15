import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { catalogue } from '../worker/catalogue.js';

const read = file => readFileSync('public/' + file, 'utf8');
const pages = ['index.html','mirror-studio.html',...catalogue.map(p => p.slug + '.html')];
test('each social preview has a unique local JPEG and a single set of absolute tags',()=>{
  const images = new Set();
  for (const file of pages) {
    const head = read(file).split('</head>')[0];
    const tags = [...head.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)">/g)];
    const fields = Object.fromEntries(tags.map(([,key,value])=>[key,value]));
    assert.equal(tags.length,Object.keys(fields).length,file);
    assert.equal(fields['og:url'],'https://nevique.com/' + (file === 'index.html' ? '' : file));
    for (const prefix of ['og:','twitter:']) {
      assert.equal(fields[prefix+'title'],'NEVIQUE — Luxury You Can Try On');
      assert.equal(fields[prefix+'description'],'Discover premium jewellery and experience our virtual Mirror Studio before you buy.');
      assert.ok(fields[prefix+'image:alt']);
    }
    const url = fields['og:image'];
    assert.match(url,/^https:\/\/nevique\.com\/assets\/social\/[a-z0-9-]+-v\d+\.jpg$/);
    assert.equal(url,fields['twitter:image']);
    assert.equal(url,fields['og:image:secure_url']);
    assert.equal(fields['og:image:width'],'1200');
    assert.equal(fields['og:image:height'],'630');
    assert.equal(fields['og:image:type'],'image/jpeg');
    assert.equal(fields['twitter:card'],'summary_large_image');
    const bytes = readFileSync('public' + new URL(url).pathname);
    assert.equal(bytes.readUInt16BE(0),0xffd8);
    assert.ok(bytes.length<1000000);
    const pos = bytes.findIndex((v,i)=>v===255 && [192,194].includes(bytes[i+1]));
    assert.ok(pos>0);
    assert.equal(bytes.readUInt16BE(pos+5),630);
    assert.equal(bytes.readUInt16BE(pos+7),1200);
    images.add(url);
  }
  assert.equal(images.size,pages.length);
});
test('Mirror share link restores a selected SKU and referral or falls back to the featured pair',()=>{
  for (const [search,target] of [
    ['?piece=petal-bloom-studs&ref=test_1','petal-bloom-studs.html?mirror=2&ref=test_1#tryon'],
    ['','doorknocker-drops.html?mirror=2#tryon'],
    ['?piece=unavailable','doorknocker-drops.html?mirror=2#tryon'],
  ]) {
    let actual;
    const location = {search,href:'https://nevique.com/mirror-studio.html'+search,replace: value=>{actual=value}};
    runInNewContext(read('mirror/share.js'),{URL,URLSearchParams,location});
    assert.equal(actual,'https://nevique.com/'+target);
  }
});
