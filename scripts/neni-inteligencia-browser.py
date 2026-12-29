"""Prueba local de integración. Solo contra la base desechable neni_kpi_lab."""
import json
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
import os
assert os.environ.get('NENI_ANALYTICS_ENV')=='lab' and '/neni_kpi_lab' in os.environ['DATABASE_URL']
web='http://localhost:4423'
def login(ctx):
    root='http://localhost:19151'
    t=ctx.request.post(root+'/auth/user/emailpass',data={'email':'denise-kpi@example.invalid','password':os.environ['LAB_PASS']}).json()['token']
    assert ctx.request.post(root+'/auth/session',headers={'Authorization':'Bearer '+t}).ok
    p=ctx.new_page()
    p.on('pageerror',lambda e: print('error',str(e)[:140]))
    p.goto(root+'/app/inteligencia',wait_until='domcontentloaded')
    return p
os.environ['NODE_OPTIONS']='--dns-result-order=ipv4first'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':1460,'height':1030})

    api='http://localhost:19151'
    assert ctx.request.get(api+'/admin/neni/indicadores').status==401
    public={'x-publishable-api-key':os.environ['LAB_KEY'],'Origin':web}
    assert ctx.request.get(api+'/admin/neni/indicadores',headers=public).status==401
    assert ctx.request.post(api+'/store/neni/eventos',headers=public,data={'events':[{'kind':'payment'}]}).status==400
    assert ctx.request.post(api+'/store/neni/eventos',headers=dict(public,Origin='https://example.invalid'),data={}).status==403
    p=ctx.new_page()
    p.set_default_timeout(9000)
    p.on('pageerror',lambda e: print('error',str(e)[:120]))
    batches=[]
    def collect(route):
        req=route.request
        assert req.headers.get('x-publishable-api-key') and not req.headers.get('referer')
        result=route.fetch()
        assert result.status==204,result.status
        batches.append(req.post_data)
        if len(batches)==1:
            route.fulfill(status=503,body='',headers={'access-control-allow-origin':web})
        else:
            route.fulfill(response=result)
    p.route('**/store/neni/eventos',collect)
    p.goto(web+'/?utm_source=facebook',wait_until='domcontentloaded')
    pink=p.locator('[data-product-handle=pink-neni]')
    pink.wait_for()
    def expose():
        pink.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        p.wait_for_timeout(1700)
    p.get_by_text('Rechazar',exact=True).click()
    expose()
    assert not batches and not p.evaluate("sessionStorage.getItem('neni_sesion_v1')")
    p.get_by_text("Configurar medición opcional").click()
    p.get_by_text("Permitir medición").click()
    expose()
    pink.locator('.product-card__media').click()
    active=p.locator('img[data-bouquet][aria-hidden=false]')
    active.wait_for()
    p.wait_for_function("""()=>document.querySelector('img[data-mode=auto][data-index="0"]')""",timeout=22000)
    p.wait_for_timeout(950)
    assert active.get_attribute('data-mode')=='auto'
    p.locator('.neni-quick-dialog__thumbnails button').nth(1).click()
    active.evaluate("el=>el.decode()")
    p.wait_for_timeout(1900)
    def hidden(value):
        p.evaluate("""v=>{Object.defineProperty(document,'hidden',{configurable:true,value:v})
                          document.dispatchEvent(new Event('visibilitychange'))}""",value)
    hidden(True)
    p.wait_for_timeout(1200)
    hidden(False)
    p.wait_for_timeout(1800)
    p.get_by_text('Agregar al carrito +',exact=True).click()
    p.wait_for_function("document.querySelector('.cart-trigger__count').textContent==='1'")
    p.keyboard.press("Escape")
    p.locator('.cart-trigger').click()
    p.locator('.cart-item__remove').click()
    p.locator('.cart-summary__empty').wait_for()
    p.keyboard.press("Escape")
    pink.locator('.product-card__footer button').click()
    p.wait_for_function("document.querySelector('.cart-trigger__count').textContent==='1'")
    p.locator('.cart-trigger').click()
    p.wait_for_timeout(3900)
    p.locator('.cart-summary__checkout').click()
    for name,value in dict(first_name="Prueba",last_name="Taller",email="demo-kpi@example.invalid",phone="+56911111111",
                           requested_date=str(date.today()+timedelta(days=5)),gift_message="PRIVADO-KPI").items():
        p.locator('[name='+name+']').fill(value)
    p.locator('.checkout-submit').click()
    p.locator('.checkout-success').wait_for()
    p.wait_for_timeout(3900)
    history=[e for b in batches for e in json.loads(b)['events']]
    events=sorted({e['id']:e for e in history}.values(),key=lambda e:e['seq'])
    assert len(history)>len(events)
    assert len({e['session'] for e in events})==1
    assert not any(x in str(history) for x in ['PRIVADO-KPI','@example','http','+569','cart_'])
    details=[e['detail'] for e in events]
    print('Eventos',len(events),'bytes con reintento',sum(len(b.encode()) for b in batches),'lotes',len(batches))
    print([(e['kind'],e.get('mode',e.get('action','')),e.get('result','')) for e in details if e['kind']!='expose'])
    assert any(e['kind']=='expose' and e['product']=='pink-neni' for e in details)
    assert sum(e.get('mode')=='auto' for e in details)==2
    assert sum(e.get('mode')=='thumbnail' for e in details)==1
    assert any(e.get('mode')=='resume' for e in details)
    assert sum(e.get('action')=='add' and e['result']=='success' for e in details)==2
    assert any(e.get('action')=='remove' and e['result']=='success' for e in details)
    assert any(e.get('result')=='saved' for e in details)
    p.get_by_text("Retirar permiso de medición").click()
    before=len(batches)
    p.goto(web)
    expose()
    p.wait_for_timeout(3800)
    assert len(batches)==before and not p.evaluate("sessionStorage.getItem('neni_sesion_v1')")
    p.close()
    mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    phone=mobile.new_page()
    if os.getenv('KPI_VITRINA'):
        hits=[]
        phone.on('request',lambda r: hits.append(r.url) if '/store/' in r.url else None)
        phone.goto('http://localhost:4424')
        phone.locator('[data-product-handle=pink-neni] .product-card__media').tap()
        phone.wait_for_timeout(1500)
        assert not hits and not phone.locator('.cart-trigger').count()
        print('Vitrina sin consultas a Medusa')
    phone.goto(web)
    phone.get_by_text('Permitir medición').tap()
    phone.route('**/store/neni/eventos',lambda r:r.abort())
    card=phone.locator('[data-product-handle=pink-neni]')
    card.scroll_into_view_if_needed()
    phone.wait_for_timeout(1400)
    card.locator('.product-card__media').tap()
    phone.wait_for_timeout(3800)
    old=phone.evaluate("""()=>{const s=JSON.parse(sessionStorage.neni_sesion_v1)
        s.time-=1900000;sessionStorage.neni_sesion_v1=JSON.stringify(s);return s.id}""")
    phone.get_by_text('Agregar al carrito +',exact=True).tap()
    phone.wait_for_function("document.querySelector('.cart-trigger__count').textContent==='1'")
    assert old!=phone.evaluate('JSON.parse(sessionStorage.neni_sesion_v1).id')
    mobile.close()
    admin=login(ctx)
    admin.locator('.ni-metrics').wait_for(timeout=30000)
    admin.set_viewport_size({'width':1460,'height':2670})
    admin.wait_for_timeout(300)
    admin.locator('.ni').screenshot(path="resumen.png")
    data=ctx.request.get(api+'/admin/neni/indicadores?product=pink-neni&device=desktop').json()
    assert data['lab'] and all(step['ordered'] for step in data['current']['traffic']['funnel'])
    assert data['baskets']['preferences']>=1
    assert ctx.request.get(api+'/admin/neni/indicadores?channel=ajeno').status==403
    assert ctx.request.get(api+'/admin/neni/indicadores?from=2024-09-30&to=2024-09-02').status==400
    assert ctx.request.get(api+'/admin/neni/indicadores?from=2021-01-01&to=2021-01-01').json()['current']['commerce']['net'] is None
    for tab in ['Catálogo y fotos','Carrito y entrega','Ventas y clientes','Taller','Calidad de datos']:
        admin.locator('.ni nav').get_by_text(tab,exact=True).click()
        admin.locator('.ni table').first.wait_for()
        if tab=='Catálogo y fotos':
            admin.locator('.ni').screenshot(path="catalogo.png")
        if tab=='Carrito y entrega':
            admin.locator('.ni').screenshot(path="embudo.png")
    admin.set_viewport_size({'width':390,'height':844})
    admin.locator('.ni nav').get_by_text('Resumen').click()
    admin.wait_for_timeout(500)
    assert admin.evaluate('document.documentElement.scrollWidth<=innerWidth')
    admin.screenshot(path='movil.png')
    browser.close()
