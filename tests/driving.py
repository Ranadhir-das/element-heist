import os,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':860,'height':480})
 p.on('pageerror',lambda e:print('ERR',e,flush=True));p.on('console',lambda m:print(m.text[:160],flush=True) if m.type=='error' else None)
 p.goto(pathlib.Path('ElementHeist.html').resolve().as_uri())
 p.set_default_timeout(45000)
 def click(s):
  print(s,flush=True);p.get_by_role('button',name=s,exact=True).first.click()
 p.wait_for_timeout(2500);print(p.locator('body').inner_text()[:300],flush=True)
 click('Start mission　 →');click('Track Carbon')
 print(p.locator('body').inner_text(),flush=True)
 click('Hijack Taxi');p.get_by_text('Get out').wait_for()
 p.screenshot(path='/tmp/taxi.jpg')
 p.keyboard.down('w');p.wait_for_timeout(1600);p.keyboard.up('w')
 click('Get out');p.wait_for_timeout(2300)
 click('•••');click('Drone');p.wait_for_timeout(1200);p.screenshot(path='/tmp/drone.jpg');click('Return')
 print('PASS')
