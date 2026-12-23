from playwright.sync_api import sync_playwright
import pathlib,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':780,'height':385},has_touch=True,is_mobile=True)
 p.set_default_timeout(60000)
 p.on('pageerror',lambda e:print('ERR',e,flush=True))
 p.goto(pathlib.Path('ElementHeist.html').resolve().as_uri())
 def touch(action,points):
  session.send('Input.dispatchTouchEvent',{'type':'touch'+action,'touchPoints':[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]})
 def press(name):
  p.get_by_role('button',name=name,exact=True).first.tap();print(name,flush=True)
 def wait():p.wait_for_timeout(800)
 press('Start mission　 →');press('Track Carbon')
 p.locator('#stick').wait_for()
 session=p.context.new_cdp_session(p)
 def angle():return p.locator('aside i').evaluate('e=>e.style.transform')
 def shift():return p.locator('#stick div').evaluate('e=>e.style.transform')
 initial=angle()
 touch('Start',[(110,280)]);touch('Start',[(110,280),(510,198)])
 touch('Move',[(159,280),(550,188)])
 wait()
 p.wait_for_function("document.querySelector('#stick div').style.transform.includes('37px')")
 assert angle()!=initial
 print('Move + look',shift(),angle(),flush=True)
 touch('End',[(159,280)]);touch('End',[]);wait()
 p.wait_for_function("document.querySelector('#stick div').style.transform==='translate(0px, 0px)'")
 print('Release',shift(),flush=True)
 press('Map');press('Street map')
 rect=p.locator('.disc').bounding_box()
 cx=rect['x']+rect['width']/2;cy=rect['y']+rect['height']/2
 touch('Start',[(cx-25,cy),(cx+25,cy)])
 touch('Move',[(cx-50,cy),(cx+50,cy)])
 wait();touch('End',[])
 p.wait_for_function("document.querySelector('.disc').style.width==='200%'")
 print('Zoom',p.locator('.disc').evaluate('el=>el.style.width'),flush=True)
 press('×');press('•••');press('School mode OFF');press('×')
 print('PASS')
