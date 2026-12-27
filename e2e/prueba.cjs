// Pruebas con datos inventados. Uso: node prueba.cjs [carpeta de capturas]
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),os=require('os');
const URL_='file://'+path.resolve(__dirname,'../app/Mi-Credito-en-Orden.html'),out=process.argv[2]||os.tmpdir();
let ok=0,mal=0;const T=(n,c,x='')=>{c?ok++:mal++;console.log((c?'PASA ':'FALLA ')+n+(c?'':' '+x))};
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mc-'));
 let ctx=await chromium.launchPersistentContext(dir,{viewport:{width:1280,height:900},acceptDownloads:true,locale:'es-US'});
 const errs=[],red=[];let si=true,dialogos=[];
 const prep=p=>{p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>!/^(file|data|blob):/.test(r.url())&&red.push(r.url()));p.on('dialog',d=>{dialogos.push(d.message());si?d.accept():d.dismiss()})};
 let p=ctx.pages()[0];prep(p);
 const iso=n=>p.evaluate(n=>sumar(hoy(),n),n), G=()=>p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('mi-credito-en-orden')),y=o.personas.find(x=>x.id===o.activa);return{...o,persona:y,errores:y.errores}});
 const msg=()=>p.textContent('#msg'),btn=n=>p.getByRole('button',{name:n,exact:true}).click();
 const cap=n=>p.screenshot({path:path.join(out,n+'.png'),fullPage:true});
 const shot=async n=>{await cap(n);await p.setViewportSize({width:390,height:844});const w=await p.evaluate(()=>document.documentElement.scrollWidth);T('movil sin desborde: '+n,w<=390,w);await cap(n+'-movil');await p.setViewportSize({width:1280,height:900})};
 await p.goto(URL_);await shot('1-vacio');
 // datos
 await p.goto(URL_+'#datos');await btn('Guardar mis datos');T('datos: nombre vacio avisa',/nombre/.test(await msg()));
 await p.fill('#nombre','María Ñúñez Prueba');await p.fill('#calle','100 Test St Apt 2');await p.fill('#ciudad','Miami, FL 33101-1234');await btn('Guardar mis datos');
 T('datos guardados',(await G()).persona.nombre==='María Ñúñez Prueba');await shot('2-datos');
 // error
 await p.goto(URL_+'#nuevo');await btn('Guardar error');T('sin tipo avisa',/Elige/.test(await msg()));
 await p.selectOption('#tipo','personal');T('personal oculta numero de cuenta',!(await p.isVisible('#ult4')));
 await p.selectOption('#tipo','saldo');await btn('Guardar error');T('saldo vacio avisa',/saldo/.test(await msg()));
 await p.fill('#x0','1250.5');await p.fill('#empresa','<img src=x onerror=alert(1)> & "Banco"');await p.locator('#ult4').pressSequentially('12a34567');T('solo 4 numeros',await p.inputValue('#ult4')==='1234');
 await btn('Guardar error');T('sin buro avisa',/informe/.test(await msg()));
 await p.getByLabel('Equifax').check();await p.getByLabel('Experian').check();
 await p.fill('#ingles','SSN 123-45-6789');await p.check('#cierto');await btn('Guardar error');T('frena seguro social',/Seguro Social/.test(await msg()));
 await p.fill('#ingles','');await p.fill('#pruebas','Bank statement\nPayment receipt');await p.uncheck('#cierto');await btn('Guardar error');T('pide confirmar que es real',/verdad/.test(await msg()));
 await p.check('#cierto');await shot('3-error');await p.locator('button[type=submit]').dblclick();
 let g=await G();T('un solo error con doble clic',g.errores.length===1,g.errores.length);const id=g.errores[0].id;
 T('html escapado',await p.locator('main img').count()===0&&!dialogos.length);
 // carta
 await p.goto(URL_+`#carta/${id}/EQ`);let c=await p.inputValue('#txt');
 T('carta completa',c.includes('$1,250.50')&&c.includes('P.O. Box 740241')&&c.includes('1234')&&c.includes('- Payment receipt')&&c.includes('María Ñúñez Prueba')&&!/undefined|NaN/.test(c),c);
 await p.click('summary');T('version en español',/saldo correcto/.test(await p.textContent('.pre')));await shot('4-carta');
 await p.emulateMedia({media:'print'});await p.evaluate(()=>dispatchEvent(new Event('beforeprint')));
 T('imprime solo la carta',await p.isVisible('#print')&&!(await p.isVisible('main'))&&(await p.textContent('#print'))===c);
 await p.pdf({path:path.join(out,'carta.pdf'),preferCSSPageSize:true});await p.emulateMedia({media:'screen'});
 await p.evaluate(()=>{window.__p=0;window.print=()=>window.__p++});
 await p.fill('#txt',c+'\nExtra line.');await btn('Imprimir carta');T('imprimir justo despues de editar',await p.evaluate(()=>__p)===1);
 await p.reload();T('edicion se guarda sola',(await p.inputValue('#txt')).endsWith('Extra line.'));
 await btn('Hoy la envié');await p.waitForSelector('#b-EQ');g=await G();T('envio anotado y texto guardado',g.errores[0].buros.EQ.enviada===await iso(0)&&g.errores[0].buros.EQ.carta.endsWith('Extra line.'));
 await p.goto(URL_+`#carta/${id}/EQ`);T('carta enviada no se edita',await p.getAttribute('#txt','readonly')!==null);
 // seguimiento
 await p.goto(URL_+`#caso/${id}`);const f=p.locator('#b-EQ'),sv=()=>f.getByRole('button',{name:'Guardar Equifax'}).click(),fm=()=>f.locator('.msg').textContent();
 await f.locator('[name=recibida]').fill(await iso(-3));await sv();T('recibida antes de enviada avisa',/antes/.test(await fm()));
 await f.locator('[name=enviada]').fill(await iso(-35));await f.locator('[name=recibida]').fill(await iso(-31));await sv();T('30 dias: vencido',/Plazo vencido/.test(await f.textContent()));
 await f.locator('[name=plazo]').selectOption('45');await sv();T('45 dias: faltan 14',/Faltan 14 días/.test(await f.textContent()));
 await f.locator('[name=resultado]').selectOption('negado');await sv();T('resultado sin fecha avisa',/Falta el día/.test(await fm()));
 await f.locator('[name=respuesta]').fill(await iso(1));await sv();T('fecha futura avisa',/futuro/.test(await fm()));
 await f.locator('[name=respuesta]').fill(await iso(0));await sv();T('negado da pasos',/queja/.test(await f.textContent()));await shot('5-caso');
 T('fechas: bisiesto, año nuevo, hora de verano',await p.evaluate(()=>sumar('2028-02-01',30)==='2028-03-02'&&sumar('2026-12-20',30)==='2027-01-19'&&sumar('2026-02-20',30)==='2026-03-22'&&!esFecha('2026-02-30')));
 // todos los tipos en los 3 buros
 T('todas las cartas salen bien',await p.evaluate(()=>{const X={dinero:['0'],fecha:['2025-03-09'],mes:['3','2025'],par:['Maria','María']};return Object.keys(TIPOS).every(t=>['EQ','EX','TU'].every(k=>['en','es'].every(l=>{const s=carta({tipo:t,empresa:'Banco',ult4:'1234',extra:X[TIPOS[t].x]||[],ingles:'Test.',pruebas:'',buros:{}},k,l);return !/undefined|NaN|null/.test(s)&&!s.includes('Invalid')})))}));
 // sin guardar
 await p.goto(URL_+`#editar/${id}`);T('buro enviado no se quita',await p.getByLabel('Equifax').isDisabled());
 await p.fill('#empresa','Banco Prueba');si=false;await p.click('nav a[href="#errores"]');await p.waitForTimeout(150);T('avisa cambios sin guardar',await p.inputValue('#empresa')==='Banco Prueba'&&p.url().includes('editar'));si=true;
 await btn('Guardar error');T('corregir conserva seguimiento',(await G()).errores[0].buros.EQ.resultado==='negado');
 await p.click('nav a[href="#inicio"]');await shot('6-inicio');
 // copia
 await p.goto(URL_+'#datos');const[d]=await Promise.all([p.waitForEvent('download'),btn('Bajar una copia')]);const cp=path.join(out,'copia.json');await d.saveAs(cp);const antes=await G();
 const mala=path.join(out,'mala.json');for(const t of['{"v":1}','hola','{"v":1,"persona":{},"errores":[{"tipo":"constructor"}]}']){fs.writeFileSync(mala,t);await p.setInputFiles('#archivo',mala);await p.waitForFunction(()=>/no es una copia/.test(document.querySelector('#msg2').textContent));await p.evaluate(()=>document.querySelector('#msg2').textContent='')}
 T('copia mala no daña nada',JSON.stringify(await G())===JSON.stringify(antes));
 await p.goto(URL_+`#caso/${id}`);await btn('Borrar');T('borrar',(await G()).errores.length===0);
 await p.goto(URL_+'#datos');await p.setInputFiles('#archivo',cp);await p.waitForTimeout(300);T('recuperar copia',JSON.stringify((await G()).errores)===JSON.stringify(antes.errores));
 // cancelar servicios
 const S=async()=>(await G()).persona.servicios,er=q=>p.locator(q+' .err').textContent();
 await p.goto(URL_+'#nuevo-servicio');await btn('Guardar servicio');T('servicio sin nombre avisa',/nombre/.test(await msg()));
 await p.fill('#snombre','<b>Monitoreo</b> Prueba');await p.fill('#sprecio','29.99');await p.fill('#scobro',await iso(3));await p.fill('#scorreo','malo');await btn('Guardar servicio');T('correo malo avisa',/correo/.test(await msg()));
 await p.fill('#scorreo','maria@example.com');await p.fill('#sdir','Billing 4111 1111 1111 1111');await btn('Guardar servicio');T('frena numero de tarjeta',/número largo/.test(await msg()));
 await p.fill('#sdir','PO Box 1\nMiami, FL 33101');await p.locator('#f-serv button[type=submit]').dblclick();T('un solo servicio con doble clic',(await S()).length===1);const sid=(await S())[0].id;
 T('avisa cobro cercano',/Cobro en 3 días/.test(await p.textContent('main'))&&await p.locator('main b').count()===0);
 await p.fill('#fconf',await iso(0));await btn('Guardar resultado');T('confirmar sin pedir avisa',/Primero anota/.test(await er('#f-fin')));
 await p.goto(URL_+`#carta-servicio/${sid}`);const sc=await p.inputValue('#txts');T('carta de cancelacion completa',sc.includes('PO Box 1')&&sc.includes('maria@example.com')&&sc.includes('no longer authorize')&&!/undefined|null/.test(sc));await shot('9-carta-servicio');
 await p.evaluate(()=>dispatchEvent(new Event('beforeprint')));T('imprime la carta de cancelacion',await p.textContent('#print')===sc);
 await p.fill('#txts',sc+'\nPS.');await p.reload();T('carta de cancelacion se guarda sola',(await p.inputValue('#txts')).endsWith('PS.'));
 await btn('Hoy la envié');await p.waitForSelector('#f-cont');T('envio de cancelacion anotado',(await S())[0].contactos[0].envio&&/Falta la confirmación/.test(await p.textContent('main')));
 await p.selectOption('#cmedio','telefono');await p.fill('#cquien','Rosa');await p.fill('#cnumero','AB-123456789');await p.fill('#fmon','5');si=false;await btn('Anotar');T('avisa si pierdes otro cambio',(await S())[0].contactos.length===1);si=true;
 await btn('Anotar');T('guarda con quien hablo y numero',(await S())[0].contactos.length===2&&/AB-123456789/.test(await p.textContent('main')));
 await p.fill('#fconf',await iso(-2));await btn('Guardar resultado');T('confirmada antes de pedir avisa',/antes/.test(await er('#f-fin')));
 await p.fill('#fconf',await iso(0));await btn('Guardar resultado');T('cancelado',/Cancelado/.test(await p.textContent('main')));
 await p.fill('#fdes',await iso(0));await p.fill('#fmon','29.99');await btn('Guardar resultado');T('cobro despues da pasos',/Te cobraron después/.test(await p.textContent('main'))&&/\$29\.99/.test(await p.textContent('main')));await shot('10-servicio');
 await p.goto(URL_+'#inicio');T('servicio sale en inicio',/Servicios por cancelar \(1\)/.test(await p.textContent('main')));await p.goto(URL_+'#servicios');await shot('11-servicios');
 await p.goto(URL_+'#datos');
 // reparar y reclamos
 await p.goto(URL_+'#reparar');await shot('12-reparar');const hr=await p.$$eval('main a.btn',a=>a.map(x=>x.getAttribute('href')));let bien=true;
 for(const x of hr){await p.goto(URL_+x);const v=await p.inputValue(x.includes('reclamo')?'#rtipo':'#tipo');if(v!==x.split('/')[1])bien=false}T('cada boton de reparar abre su formulario',bien&&hr.length>=15,hr.length);
 await p.goto(URL_+'#nuevo/vieja');await p.fill('#x0',await iso(-2000));await p.fill('#empresa','Banco');await btn('Guardar error');T('menos de 7 años no se acepta',/7 años/.test(await msg()));
 await p.goto(URL_+'#nuevo-reclamo/tarjeta');await btn('Guardar reclamo');T('reclamo sin empresa avisa',/empresa/.test(await msg()));
 await p.fill('#rempresa','<i>Tarjeta</i> Prueba');await btn('Guardar reclamo');T('reclamo sin motivo avisa',/Elige/.test(await msg()));
 await p.selectOption('#rmotivo','noauth');await p.fill('#rmonto','0');await btn('Guardar reclamo');T('monto cero avisa',/cantidad/.test(await msg()));
 await p.fill('#rmonto','45.10');await p.fill('#rfecha2',await iso(-10));await p.fill('#rfecha',await iso(-20));await btn('Guardar reclamo');T('estado antes del cobro avisa',/antes del cobro/.test(await msg()));
 await p.fill('#rfecha',await iso(-5));await p.fill('#ringles','Card 4111 1111 1111 1111');await p.check('#rcierto');await btn('Guardar reclamo');T('reclamo frena numero de tarjeta',/número largo/.test(await msg()));
 await p.fill('#ringles','');await shot('13-reclamo-form');await p.locator('#f-rec button[type=submit]').dblclick();const R=async()=>(await G()).persona.reclamos;T('un solo reclamo con doble clic',(await R()).length===1);const rid=(await R())[0].id;
 T('plazo de 60 dias',/Debe llegar en 55 días/.test(await p.textContent('main'))&&await p.locator('main i').count()===0);
 await p.goto(URL_+`#carta-reclamo/${rid}`);const rc=await p.inputValue('#txts');T('carta de reclamo completa',rc.includes('$45.10')&&rc.includes('did not authorize')&&!/undefined|null|NaN/.test(rc),rc);await shot('14-reclamo-carta');
 await p.fill('#txts',rc+'\nPS2.');await btn('Hoy la envié');await p.waitForSelector('#f-seg');T('reclamo enviado queda guardado',(await R())[0].enviada===await iso(0)&&(await R())[0].carta.endsWith('PS2.'));
 await p.goto(URL_+`#editar-reclamo/${rid}`);T('reclamo enviado no se edita',await p.locator('#f-rec').count()===0);
 await p.goto(URL_+`#reclamo/${rid}`);await p.fill('#genv',await iso(-100));await p.fill('#grec',await iso(-95));await btn('Guardar seguimiento');T('reclamo vencido da pasos',/Plazo vencido/.test(await p.textContent('main'))&&/queja/.test(await p.textContent('main')));await shot('15-reclamo');
 await p.selectOption('#gres','si');await btn('Guardar seguimiento');T('resultado sin dia avisa',/Falta el día/.test(await er('#f-seg')));await p.fill('#gresp',await iso(0));await btn('Guardar seguimiento');T('reclamo terminado',/Aceptaron/.test(await p.textContent('main .tag')));
 T('todas las cartas a empresas salen bien',await p.evaluate(()=>Object.keys(REC).every(t=>(REC[t].mot||['']).every(m=>['en','es'].every(l=>{const s=cartaR(limpiarRec({tipo:t,empresa:'X',motivo:m,monto:'5',fecha:'2026-01-05',fecha2:'2026-01-02',mes:'2025-03'},'abcd'),l);return !/undefined|null|NaN/.test(s)})))));
 const cs=path.join(out,'casos.json');fs.writeFileSync(cs,JSON.stringify({v:2,personas:[{id:'pers1',nombre:'maria nunez  prueba',calle:'x',ciudad:'x',errores:[{id:'nuevo1',tipo:'cierre',empresa:'Suma',extra:['2024-08-06'],buros:{EQ:{}}}]}]}));
 const nE=(await G()).errores.length;for(const v of[1,2]){await p.goto(URL_+'#datos');await p.setInputFiles('#sumar',cs);await p.waitForURL(/#inicio/)}
 g=await G();T('sumar casos no borra ni repite',g.personas.length===1&&g.errores.length===nE+1&&g.persona.reclamos.length===1&&g.persona.calle==='100 Test St Apt 2');
 await p.evaluate(()=>{db.errores=db.errores.filter(e=>e.id!=='nuevo1');guardar()});
 await p.goto(URL_+'#datos');
 // familia
 await btn('Agregar a un familiar');await p.fill('#nombre','Luis Prueba');await p.fill('#calle','200 Test St');await p.fill('#ciudad','Tampa, FL 33601');await btn('Guardar mis datos');
 g=await G();T('familiar agregado, sin errores ajenos',g.personas.length===2&&g.persona.nombre==='Luis Prueba'&&!g.errores.length&&g.personas[0].errores.length===1);await shot('7-familia');
 await p.goto(URL_+'#nuevo');await p.selectOption('#tipo','ajena');await p.fill('#empresa','Tienda Luis');await p.getByLabel('TransUnion').check();await p.check('#cierto');await btn('Guardar error');
 const idL=(await G()).errores[0].id;await p.goto(URL_+`#carta/${idL}/TU`);const cl=await p.inputValue('#txt');T('carta del familiar lleva sus datos',cl.includes('Luis Prueba')&&cl.includes('Tampa')&&!cl.includes('María'));
 await p.fill('#txt',cl+'\nLuis.');await p.selectOption('#sel-p',{label:'María Ñúñez Prueba'});await p.waitForTimeout(150);let tx=await p.textContent('main');T('cambiar de persona separa los casos',/Banco Prueba/.test(tx)&&!/Tienda Luis/.test(tx)&&/Luis Prueba/.test(tx));await shot('8-inicio-familia');
 await p.goto(URL_+'#nuevo');await p.fill('#empresa','x');si=false;await p.selectOption('#sel-p',{label:'Luis Prueba'});T('cambiar de persona avisa sin guardar',await p.inputValue('#empresa')==='x'&&(await G()).persona.nombre.startsWith('María'));si=true;
 await p.goto(URL_+'#datos');await p.waitForTimeout(150);const[d2]=await Promise.all([p.waitForEvent('download'),btn('Bajar una copia')]);const cf=path.join(out,'familia.json');await d2.saveAs(cf);const fam=(await G()).personas;
 await btn('Quitar a Luis Prueba');T('quitar familiar',(await G()).personas.length===1&&!(await p.isVisible('#quien')));
 await p.setInputFiles('#archivo',cf);await p.waitForTimeout(300);T('copia recupera a la familia',JSON.stringify((await G()).personas)===JSON.stringify(fam));
 T('datos de la version anterior se conservan',await p.evaluate(()=>{const o=limpiar({v:1,persona:{nombre:'Ana',calle:'c',ciudad:'d'},copia:'',errores:[{id:'abcd1',empresa:'B',tipo:'ajena',buros:{EQ:{enviada:'2026-01-02',carta:'t'}}}]});return o.persona.nombre==='Ana'&&o.errores[0].buros.EQ.carta==='t'}));
 // cerrar y abrir navegador
 await ctx.close();ctx=await chromium.launchPersistentContext(dir,{viewport:{width:1280,height:900}});p=ctx.pages()[0];prep(p);await p.goto(URL_);T('datos siguen al cerrar y abrir',/Banco Prueba/.test(await p.textContent('main')));
 // teclado
 await p.goto(URL_+'#nuevo');await p.focus('#tipo');for(let i=0;i<14&&!(await p.evaluate(()=>document.activeElement.type==='submit'));i++)await p.keyboard.press('Tab');T('teclado llega a guardar',await p.evaluate(()=>document.activeElement.type==='submit'));
 T('campos con etiqueta',await p.evaluate(()=>[...document.querySelectorAll('input,select,textarea')].every(x=>x.labels.length)));
 // datos dañados
 await p.evaluate(()=>localStorage.setItem('mi-credito-en-orden','{roto'));await p.reload();T('datos dañados: avisa y aparta',await p.evaluate(()=>/Aparté/.test(document.querySelector('main').textContent)&&Object.keys(localStorage).some(k=>k.includes('danado'))));
 T('sin errores en consola',!errs.length,errs.join('|'));T('cero conexiones a internet',!red.length,red.join());
 await ctx.close();console.log(`\n${ok} pasan, ${mal} fallan`);process.exit(mal?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
