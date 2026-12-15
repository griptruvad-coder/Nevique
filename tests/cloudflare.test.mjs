import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/api/[[path]].js';

test('Pages preserves API method, query, body and browser origin', async t => {
  const origin='https://example.pages.dev';
  t.mock.method(globalThis,'fetch',async (req, options)=>{
    assert.equal(req.url,'https://nevique.onrender.com/api/cart?test=1');
    assert.equal(req.method,'POST');
    assert.equal(req.headers.get('origin'),origin);
    assert.equal(await req.text(),'{}');
    assert.equal(options.redirect,'manual');
    return new Response('ok',{status:201});
  });
  const request=new Request(origin+'/api/cart?test=1',{method:'POST',headers:{Origin:origin},body:'{}'});
  const result=await onRequest({request});
  assert.equal(result.status,201);
  assert.equal(await result.text(),'ok');
  assert.match(result.headers.get('cache-control'),/no-store/);
});
test('Pages forwards redirects without following them',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:302,headers:{Location:'/account.html'}}));
  const result=await onRequest({request:new Request('https://example.pages.dev/api/auth/google')});
  assert.equal(result.status,302);
  assert.equal(result.headers.get('location'),'/account.html');
});
test('static paths stay outside the proxy',async()=>{
  assert.equal((await onRequest({request:new Request('https://example.pages.dev/style.css')})).status,404);
});
