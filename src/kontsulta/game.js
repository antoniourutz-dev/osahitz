import {stories, cases} from './content.js';
import {madridDate} from '../data/activityRecords';

// Curated dialogue and exercise definitions are shared. Progress belongs to the player.
const drills=[
 {type:'time',g:6,link:20,title:'Lanetik atera eta gero',text:'Asteazkenean bostetan ateratzen naiz lantegitik. Gutxienez ordu erdi behar dut iristeko. Egun horretan libre duzuen lehen tartea emango didazu?',days:['Asteartea','Asteazkena','Osteguna'],slots:[['16:30','17:30','18:00'],['15:30','16:00','18:00'],['17:00','17:30','18:00']],answer:5,early:'17:00etan bukatzen du lana eta ordu erdi behar du bidean.',late:'Badago lehenagoko tarte bat.',why:'17:30etik aurrera irits daiteke. Asteazkenean 18:00etako tartea du aukeran.',result:'Asteazkenean, arratsaldeko seietan. Ondo datorkizu?'},
 {type:'time',g:0,link:0,title:'Biak egun berean',text:'Ostegunean 09:15ean dut analisia. Egun berean nahi nuke kontsulta, arratsaldeko lauretatik aurrera eta bostak baino lehen.',days:['Asteazkena','Osteguna','Ostirala'],slots:[['15:45','16:15','17:30'],['15:30','16:30','17:00'],['15:15','16:00','16:45']],answer:4,early:'Lauretatik aurrera eskatu du.',late:'«Bostak baino lehen» esan du. 17:00etan beranduegi da.',why:'16:30eko tarteak bakarrik betetzen ditu bi baldintzak ostegunean.',result:'Ostegunean bi hitzordu dituzu. Bigarrena arratsaldeko lau eta erdietan.'},
 {type:'time',g:3,link:9,title:'Eskolara itzuli aurretik',text:'Gaur astelehena da, eta Oierrek pediatrarengana joan behar du. Hamarretarako hemen egongo gara. Zein da hortik aurrerako lehen tartea?',days:['Astelehena','Asteartea','Asteazkena'],slots:[['10:00','10:15','11:00'],['09:30','10:00','11:15'],['09:15','09:45','10:30']],answer:0,early:'Hamarretarako iritsiko dira.',late:'Astelehenean badago beste tarte bat, lehenago.',why:'Hamarretarako irits daitezke. Ez dute hurrengo tartera arte itxaron behar.',result:'Gaur, goizeko hamarretan, pediatrarekin.'},
 {type:'fix',g:2,link:7,title:'Atzo hasi zen?',text:'Duela bi aste hasi nintzen ezkerreko belaunean mina nabaritzen. Atzo, eskailerak jaistean, gehiago nabaritu nuen.',parts:['Ezkerreko belaunean','atzo hasi zen mina.','Jaistean areagotu zen.'],bad:1,options:['atzo arindu zen mina.','duela bi aste hasi zen mina.','gaur hasi da mina.'],answer:1,why:'Atzo mina areagotu zitzaion. Hasiera eta okertzea bereizi ditu.',result:'Duela bi aste hasi zitzaizun, eta atzo okerrera egin zuen. Hala da?'},
 {type:'fix',g:8,link:25,title:'Zer esan dute farmazian?',text:'Farmazian esan didate errezeta ez dela ageri. Ez dakit zergatik. Medikuak begiratzea nahi nuke.',parts:['Errezeta iraungita dago.','Unaik deitu du farmaziatik.','Medikuak berrikustea nahi du.'],bad:0,options:['Errezeta ez da ageri.','Beste botika bat nahi du.','Ez du errezetarik eskatu.'],answer:0,why:'Oraindik ez dakigu zergatik ez den ageri. Ez dugu arrazoirik asmatu behar.',result:'Ez dela ageri esan dizute. Arrazoia egiaztatzeko eskatu duzu.'},
 {type:'fix',g:1,link:4,title:'Deia entzun ezinik',text:'Zarata honekin ez dut deia ondo entzuten. Hurbilduko zara, mesedez? Aurpegia ikusten badizut, hobeto ulertuko dizut.',parts:['Zarata handia dago.','Joxek ez du deia ondo entzuten.','Telefonoz deitzeko eskatu du.'],bad:2,options:['Ozenago deitzeko eskatu du.','Txanda aurreratu nahi du.','Aurrez aurre hitz egin nahi du.'],answer:2,why:'Hurbiltzea eta aurpegia ikustea eskatu du, ez deia beste bide batetik egitea.',result:'Hurbildu egingo naiz. Horrela hobeto?'},
 {type:'note',g:7,link:21,title:'Norekin hitz egin?',text:'Alaba nirekin etorri da. Hasieran bakarrik egon nahi dut medikuarekin. Gero neuk esango dizuet sartzea nahi dudan.',choices:['Alabarekin etorri da.','Hasieran bakarrik sartu nahi du.','Gero berak erabakiko du.','Alaba bakarrik etorri da.','Biak batera sartuko dira hasieran.','Alabak hartuko du erabakia.'],tips:['Biak zentroan daude.','Sartzeko uneaz ari da.','Fatimak berak erabaki nahi du.'],why:'Haren hitzetan bi une bereizten dira. Ez dugu azken erabakia aurreratu.',result:'Hasieran bakarrik sartuko zara. Gero zuk esango diguzu.'},
 {type:'note',g:5,link:17,title:'Agiria eskuan',text:'Dagoeneko eman didate bertaratze-agiria. Medikua une batez ikusi nahi nuke. Nahiago dut galdera berari egin. Hemen geratuko naiz zain.',choices:['Agiria jaso du.','Medikuarekin hitz egin nahi du.','Zentroan geratuko da zain.','Agiria falta zaio.','Erizaina ikusi nahi du.','Etxera joan da.'],tips:['«Dagoeneko» hitzari erreparatu.','Nori egin nahi dio galdera?','Zentroan itxarongo du.'],why:'Nereak agiria badu. Ez dugu jaso zein den medikuari egin nahi dion galdera.',result:'Nerea zure zain dago. Agiria badu, baina beste galdera bat egin nahi dizu.'},
 {type:'note',g:4,link:13,title:'Txostena eskuan',text:'Txostena ireki dut, baina zati bat ez dut ulertu. Medikuarekin argitu nahi nuke. Aukeran, nahiago dut zentrora joan.',choices:['Txostena ireki du.','Azalpena eskatu du.','Aurrez aurre nahiago du.','Ez du txostena irekitzerik izan.','Beste kopia bat eskatu du.','Telefonoz bakarrik nahi du.'],tips:['Txostena irakurtzeko modua izan du.','Zer egin nahi du zalantzarekin?','«Aukeran» lehentasuna da, ez baldintza.'],why:'Koldok medikuaren azalpena nahi du. Beste aukera batzuk ez ditu baztertu.',result:'Ahal bada, aurrez aurre azalduko diozu txostena?'},
 {type:'time',g:0,link:0,title:'Aneren deia',text:'Kaixo, Ane naiz. Ostegun goizeko hitzordua aldatu nahi dut. Egun berean, arratsaldeko lau eta erdietatik aurrera, zein da lehen ordu librea?',days:['Osteguna','Ostirala'],slots:[['16:15','16:40','17:10'],['16:30','16:45','17:00']],answer:1,early:'Lau eta erdiak baino lehen ezin da etorri.',late:'Badago tarte bat lehenago.',why:'Lau eta erdiak 16:30 dira. Handik aurrerako lehen tartea 16:40koa da.',result:'Ostegunean, 16:40an. Ondo datorkizu?'},
 {type:'fix',g:0,link:1,title:'Egiaztatu oharra',text:'Bai, osteguneko lauak eta berrogei ondo datorkit. Kontsulta bakarrik aldatu nahi dut. Analisiaren ordua bere horretan utzi.',parts:['Ostegunean etorriko da.','Kontsulta 16:40an izango da.','Analisia ere aldatu behar da.'],bad:2,options:['Analisia bere horretan utzi.','Analisia bertan behera utzi.','Analisia arratsaldera pasatu.'],answer:0,why:'Anek ez du analisia aldatu edo bertan behera utzi nahi.',result:'Kontsulta bakarrik aldatu dugu. Analisia lehengo orduan izango duzu.'},
 {type:'note',g:0,link:2,title:'Pasatu mezua erizainari',text:'Beste kontu bat. Erizainarekin hitz egin nahi nuke. Bihar goizean deituko dit? Hamabietan lanean hasiko naiz.',choices:['Anek erizainarekin hitz egin nahi du.','Bihar deitzeko eskatu du,','eguerdia baino lehen.','Anek medikuarekin hitz egin nahi du.','Gaur deitzeko eskatu du,','eguerditik aurrera.'],tips:['Norekin hitz egin nahi du?','Zein egunetan deituko dio erizainak?','Hamabietan lanean hasiko da.'],why:'Mezuan nor, noiz eta zer ordutarako zehaztu ditugu.',result:'Anek deitu du. Bihar eguerdia baino lehen deitzerik baduzu?'}
];
const drillsLabel={time:'Agenda',fix:'Oharra zuzendu',note:'Mezua utzi'};
const duos=[
 {g:0,link:2,role:'Harrerako langilea',say:'Bihar bi hitzordu ditut eta mezu bat iritsi zait. Deituko didazue?',secret:'Hamabietan lanean hasiko zara. Ahal bada, lehenago jasoko zenuke deia. Hitzorduak ez dituzu aldatu nahi.',task:'Anek deia eskatu du. Jakin ezazu noiz datorkion ondo, ezer agindu gabe.',hint:'Zer ordutan har dezakezu deia?',opts:['Eguerdia baino lehen deitzen saiatuko gara.','Eguerditik aurrera deitzea nahi du.','Biharko bi hitzorduak aurreratu nahi ditu.'],confirm:'Hamabiak baino lehen deitzen saiatuko gara. Ondo ulertu dizut?'},
 {g:1,link:4,role:'Erizaina',say:'Barkatu, ez dut nire izena entzun.',secret:'Gelaren zenbakia badakizu. Nahiago duzu norbait zuregana hurbiltzea eta aurrez aurre hitz egitea. Horrela hobeto ulertzen duzu.',task:'Zarata dago itxarongelan. Argitu zer egin dezakezun Joxek hurrengo deia entzun dezan.',hint:'Nola emango dizugu abisua?',opts:['Hurbildu eta aurrez aurre hitz egin.','Gelaren zenbakia idatzi eta eman.','Telefonoz deitu, gelara etor dadin.'],confirm:'Zuregana hurbilduko naiz txanda iristen zaizunean. Horrela hobeto?'},
 {g:2,link:8,role:'Familia-medikua',say:'Belaunak kezkatuta nauka. Batez ere goizetan.',secret:'Biloba eskolara oinez eramatea da zuretzat garrantzitsuena. Arratsaldeko paseoa, ostera, beste egun baterako utz dezakezu.',task:'Mirenek goizak aipatu ditu. Galdetu eguneroko zein jarduerak kezkatzen duen gehien.',hint:'Zer egin nahi zenuke berriro lasai?',opts:['Biloba oinez eskolara eraman.','Goizero lanera bizikletaz joan.','Arratsaldeko paseoa berreskuratu.'],confirm:'Bilobarekin eskolara oinez joatea da zuretzat garrantzitsuena, ezta?'},
 {g:3,link:10,patient:'Oier',role:'Erizaina',say:'Itxaron pixka bat, mesedez.',secret:'Zeuk azaldu nahi duzu zer gertatu zaizun. Eskua erakutsi aurretik zer egingo dizuten jakin nahi duzu. Ama zurekin geratuko da.',task:'Oierrek itxaroteko eskatu dizu. Galdetu zer behar duen eskua erakutsi aurretik.',hint:'Oier, zer nahi duzu lehenengo egitea?',opts:['Lehenengo, zer egingo dugun kontatu.','Amari eskatu kanpoan itxaroteko.','Amari eskatu gertatutakoa azaltzeko.'],confirm:'Lehenengo zer egingo dugun esango dizut. Gero zuk esango didazu noiz hasi.'},
 {g:4,link:13,role:'Harrerako langilea',say:'Txostenari buruz medikuarekin hitz egin nahi nuke.',secret:'Ahal bada, aurrez aurre egon nahi duzu. Ezin bada, telefonoz ere moldatuko zara. Txostena zabaldu duzu dagoeneko.',task:'Medikuari mezua utziko diozu. Argitu nola hitz egin nahi duen Koldok.',hint:'Nahiago duzu hona etorri ala telefonoz hitz egin?',opts:['Ahal bada, aurrez aurre. Bestela, telefonoz.','Aurrez aurre bakarrik.','Telefonoz nahiago du, aukeran.'],confirm:'Lehenengo aurrez aurreko aukera begiratuko dugu. Bestela, telefonoz ere moldatuko zara?'},
 {g:5,link:17,role:'Harrerako langilea',say:'Gauza bat ahaztu zait kontsultan. Itxarongo dut hemen?',secret:'Agiria baduzu. Gaur, zentrotik irten aurretik, medikuari galdera bat egin nahi diozu. Ez duzu gaia harreran azaldu nahi.',task:'Medikuarentzako oharra prestatu. Argitu Nereak noiz hitz egin nahi duen. Ez eskatu galderaren xehetasunik.',hint:'Gaur hitz egin nahi duzu medikuarekin ala beste egun batean?',opts:['Gaur hitz egin nahi du, irten aurretik.','Bihar deitzea eskatu du.','Hurrengo kontsultan galdetuko du.'],confirm:'Gaur, irten aurretik, berarekin egon nahi duzula esango diot.'},
 {g:6,link:19,role:'Fisioterapeuta',say:'Bihurkinarekin lanean ari naizenean nabaritzen dut mina.',secret:'Bihurkinari heltzean ez duzu minik. Torlojua estutzeko eskumuturra biratzean bai. Askatzean, berriz, ez.',task:'Mikelek bihurkina aipatu du. Zehaztu zer mugimendu egiten duen mina nabaritzean.',hint:'Bihurkinari heltzean ala biratzean? Eta zein aldetara biratzean?',opts:['Torlojua estutzeko biratzean.','Torlojua askatzeko biratzean.','Bihurkinari heldu bezain laster.'],confirm:'Estutzean bai, baina askatzean ez. Ondo ulertu dut?'},
 {g:7,link:23,role:'Familia-medikua',say:'Alaba kanpoan daukat nire zain.',secret:'Hasieran bakarrik egon nahi duzu. Amaieran alaba sartzea nahi duzu, hurrengo hitzorduari buruz elkarrekin hitz egiteko.',task:'Fatima kontsultan sartu da. Ez dakizu alaba ere sartuko den. Argitu Fatimak zer nahi duen.',hint:'Nahi duzu alaba sartzea? Noiz?',opts:['Hasieran bakarrik. Amaieran, alabarekin.','Biak batera hasieratik.','Kontsulta osoa bakarrik.'],confirm:'Biok bakarrik hasiko gara. Amaieran alabari sartzeko esango diogu, ados?'},
 {g:8,link:25,role:'Erizaina',say:'Medikuak deituko zidala esan zidaten. Zain nago.',secret:'Ostiral goiza adostu zenuten, baina ez zenuten ordu zehatzik jarri. Zuk goizeko bederatzietan deitzea nahiko zenuke.',task:'Lankideari mezua pasako diozu. Bereizi zer adostu zuten eta zer nahi lukeen Unaik.',hint:'Zer ordutan deituko zizutela esan zizuten, zehazki?',opts:['Ostiral goizean, ordua zehaztu gabe.','Ostiralean bederatzietan, hitzartuta.','Ostiral arratsaldean, ordua zehaztu gabe.'],confirm:'Ostiral goiza adostu zenuten. Bederatziak ondo datozkizu, baina ordu hori ez dago baieztatuta.'}
];

export function mountGame(root,session,onProgress=(_state)=>{}){
let shift=null,seenDrills=new Set(),revision=new Set();
function dayIndex(date=new Date()){
 return Math.floor(Date.parse(madridDate(date)+'T00:00:00Z')/86400000)
}
const dayNumber=dayIndex();
function firstTurn(day){return [[0,4,6],[1,3,7],[2,5,8]][(day+2)%3]}
let nextTurn=firstTurn(dayNumber);
function planTurn(){
 const ids=['time','fix','note'].map(type=>{
  const all=drills.map((d,k)=>k).filter(k=>k<9&&drills[k].type===type);
  const free=all.filter(k=>!seenDrills.has(k));
  return shuffle(free.length?free:all.filter(k=>!shift.ids.includes(k)))[0]
 });
 return ids
}
function startShift(review=false,call=false){
 const ids=call?[9,10,11]:review?[...revision].slice(0,3):nextTurn;
 if(!ids.length)return;
 shift={ids,round:0,review,call,solved:false,selected:[],error:'',slips:new Set(),order:shuffle([0,1,2,3,4,5])};
 page='shift'
}
function solveDrill(error=''){
 const q=shift,id=q.ids[q.round];
 q.error=error;
 if(error){q.slips.add(id);revision.add(id);return}
 q.solved=true;seenDrills.add(id);if(!q.slips.has(id))revision.delete(id);else{revision.delete(id);revision.add(id)}
}
function playDrill(cmd,n){
 const q=shift,id=q.ids[q.round],v=drills[id];
 if(cmd==='more'&&q.solved){
   q.round++;if(q.round===q.ids.length&&!q.review)nextTurn=planTurn();q.solved=false;q.selected=[];q.error='';q.order=shuffle([0,1,2,3,4,5]);return
 }
 if(!v||q.solved)return;
 if(cmd==='slot'){
   q.selected=[n];
   solveDrill(n===v.answer?'':Math.floor(n/3)!==Math.floor(v.answer/3)?'Beste egun bat eskatu du. Irakurri berriro mezua.':n<v.answer?v.early:v.late)
 }else if(cmd==='part'){
   q.selected=[n];q.error=n===v.bad?'':'Zati hori bat dator esandakoarekin. Bilatu beste bat.';if(q.error)solveDrill(q.error)
 }else if(cmd==='replace'){q.selected=[v.bad,n];solveDrill(n===v.answer?'':v.why)}
 else if(cmd==='tile'){
   q.error='';
   if(q.selected.includes(n))q.selected=q.selected.filter(k=>k!==n);
   else if(q.selected.length<3)q.selected.push(n);
   else q.error='Kendu zati bat beste bat aukeratzeko.'
 }else if(cmd==='verify'){
   if(q.selected.length!==3){q.error='Aukeratu hiru zati.';return}
   const wrong=q.selected.find(k=>k>=3);
   solveDrill(wrong===undefined?'':v.tips[wrong-3])
 }
}
function shiftView(){
 const q=shift,id=q.ids[q.round],v=drills[id],over=!v;
 let html='<div class="smallhead">'+btn('home',ico('back')+' Itzuli','plain')+'<span class="count">'+(q.review?'Berrikuspena':q.call?'Aneren deia':'Txanda laburra')+' · '+Math.min(q.round+1,q.ids.length)+' / '+q.ids.length+'</span></div>';
 if(over){
  const first=q.ids.length-q.slips.size;
  return html+'<section class="shift-panel appear"><div class="eyebrow">Txanda amaituta</div><h1>'+(first===q.ids.length?'Dena lehenengoan!':'Dena argituta!')+'</h1><p class="note">'+first+' / '+q.ids.length+' lehenengoan</p>'+q.ids.map(k=>{const d=drills[k];return btn('scene:'+d.link,portrait(d.g,'thumb')+'<span><small>'+stories[d.g].name+' · '+(q.slips.has(k)?'Zuzenduta':'Lehenengoan')+'</small>'+d.result+'</span>'+ico('chev'),'storylink shiftlink')}).join('')+'<p class="note">Sakatu esaldi bat pertsona horren istorioan sartzeko.</p>'+btn('start','Beste txanda bat '+ico('go'),'primary')+(revision.size?btn('review','Berrikusi zailenak · '+Math.min(revision.size,3),'plain'):'')+btn('home','Itzuli egoeretara','plain')+'</section>'
 }
 const who=stories[v.g].name;
 html+='<section class="shift-panel appear"><div class="split"><div class="eyebrow">'+drillsLabel[v.type]+'</div><div class="timeline">'+q.ids.map((k,j)=>'<i class="'+(j<=q.round?'active':'')+'"></i>').join('')+'</div></div><h2>'+v.title+'</h2>'+speakerBox(v.g,v.g===3?'Leire':who,v.text);
 if(q.solved)return html+'<div role="status" class="donebox"><div class="eyebrow">'+(q.slips.has(id)?'Argituta':'Ondo jaso duzu')+'</div><p>'+v.result+'</p><small>'+v.why+'</small></div>'+btn('more',(q.round+1===q.ids.length?'Txanda amaitu':'Hurrengoa')+' '+ico('go'),'primary')+'</section>';
 if(v.type==='time'){
  html+='<h3>Aukeratu tarte bat agendan</h3><div class="slots">'+v.days.map((d,j)=>'<div><strong>'+d+'</strong>'+v.slots[j].map((t,k)=>btn('slot:'+(3*j+k),'<span class="visuallyHidden">'+d+' </span>'+t,'',q.selected[0]===3*j+k)).join('')+'</div>').join('')+'</div>'
 }else if(v.type==='fix'){
  const found=q.selected[0]===v.bad;
  html+='<h3>'+(found?'Nola zuzenduko duzu?':'Ukitu oharrean gaizki dagoen zatia')+'</h3><div class="document">'+v.parts.map((t,i)=>btn('part:'+i,t,'',q.selected[0]===i)).join(' ')+'</div>';
  if(found)html+='<div class="actions">'+v.options.map((t,k)=>btn('replace:'+k,t,'choice',q.selected[1]===k)).join('')+'</div>'
 }else{
   html+='<div class="split"><h3>Osatu lankidearentzako mezua</h3><span class="count">'+q.selected.length+' / 3</span></div><div class="document" role="status">'+(q.selected.length?[...q.selected].sort((a,b)=>a%3-b%3).map(k=>v.choices[k]).join(' '):'Aukeratu hiru zati. Hemen agertuko dira.')+'</div><div class="tiles">'+q.order.map(k=>btn('tile:'+k,v.choices[k],'',q.selected.includes(k))).join('')+'</div>'+btn('verify','Egiaztatu mezua','primary')
 }
 return html+(q.error?'<div class="branch" role="status">'+q.error+'</div>':'')+'</section>'
}

let pair=null,duoQueue=[];
function newDuo(){
 if(!duoQueue.length){
  duoQueue=shuffle(duos.map((v,k)=>k));
  if(!pair)duoQueue.sort((a,b)=>Number(b===(dayNumber+1)%duos.length)-Number(a===(dayNumber+1)%duos.length));
  if(duoQueue[0]===pair?.id)duoQueue.push(duoQueue.shift());
 }
 pair={id:duoQueue.shift(),phase:-1,order:shuffle([0,1,2]),miss:[],help:false};
 page='duo'
}
function pairView(){
 const p=pair,v=duos[p.id],who=v.patient||stories[v.g].name;
 let html='<div class="smallhead">'+btn('home',ico('back')+' Itzuli','plain')+'<span class="count">Binaka · '+who+'</span></div><section class="shift-panel duo appear">';
 if(p.phase===-1){
  html+='<div class="eyebrow">Binaka · Mugikor bakarra</div><h2>Nor izango da '+who+'?</h2>'+speakerBox(v.g,who,v.say)+'<p class="note"><b>Lehenengo jokalaria</b> · '+who+' izango zara. Irakurri hurrengo txartela lankideak ikusi gabe.</p><p class="note"><b>Bigarren jokalaria</b> · '+v.role+' izango zara. Itxaron lankideak mugikorra eman arte.</p>'+btn('private','Erakutsi txartela '+ico('go'),'primary')+btn('home','Bakarrik jokatu','plain');
 }else if(p.phase===0){
  html+='<div class="eyebrow">Lehenengo jokalaria · Pazientea</div><h2>Zu zara '+who+'</h2><p class="note">Irakurri txartela zuk bakarrik. Esan lehen esaldia ozen, eta utzi gainerakoa lankideak galdetzen dizunerako.</p>'+speakerBox(v.g,who,v.say)+'<div class="document"><b>Zuretzat bakarrik</b><p>'+v.secret+'</p></div>'+btn('handover','Ezkutatu txartela eta pasa mugikorra '+ico('go'),'primary');
 }else if(p.phase===1){
  html+='<div class="eyebrow">Bigarren jokalaria · '+v.role+'</div><h2>Zure txanda da</h2>'+speakerBox(v.g,who,v.say)+'<div class="brief">'+v.task+'</div><h3>Egin galdera lankideari</h3><p class="note">Erantzuna entzun ondoren, aukeratu zer idatziko zenukeen.</p>'+btn('duohint',p.help?'Ezkutatu adibidea':'Galdera baten adibidea','plain')+(p.help?'<p class="hint">'+v.hint+'</p>':'')+btn('heard','Entzun dut erantzuna '+ico('go'),'primary');
 }else if(p.phase===2){
  html+='<div class="eyebrow">'+v.role+'</div><h2>Zer jaso duzu?</h2><p class="note">'+v.task+'</p>'+(p.miss.length?'<p class="branch" role="status">Xehetasun bat ez dator bat. Galdetu berriro lankideari.</p>':'')+'<div class="actions">'+p.order.filter(n=>!p.miss.includes(n)).map(n=>btn('write:'+n,v.opts[n]+ico('chev'),'choice')).join('')+'</div>'+btn('askagain','Itzuli galderara','plain');
 }else{
  html+='<div class="eyebrow">Biok batera</div><h2>Berretsi entzundakoa</h2><p class="note">Esan esaldi hau lankideari eta galdetu ea zerbait falta den.</p><div class="donebox"><p>'+v.confirm+'</p></div><p class="note"><b>'+who+'</b> · '+v.secret+'</p>'+btn('duonext','Aldatu rolak eta jokatu berriro '+ico('go'),'primary')+btn('scene:'+v.link,who+' · Ikusi elkarrizketa','plain')+btn('home','Amaitu','plain');
 }
 return html+'</section>'
}

const $=id=>root.getElementById(id);
const main=$('main');
const icons={
  Fisioterapia:'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12M3 12h3M18 12h3',
  back:'M19 12H5m7-7-7 7 7 7',go:'M5 12h14m-7-7 7 7-7 7',chev:'m9 6 6 6-6 6',ok:'m4 12 5 5L20 6',
  star:'m12 2 3 6.6 7 .9-5.3 5.1 1.4 7.3-6.1-3.5-6.1 3.5 1.4-7.3L2 9.5l7-.9Z',
  Guztiak:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  Harrera:'M3 16h18v5H3zM5 16v-2a7 7 0 0 1 14 0v2M12 7V3M10 3h4',
  Telefonoa:'M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4q0 2-2 2C10 20 4 14 3 5q0-2 2-2Z',
  Erizaintza:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  Medikuntza:'M5 3H3v5a5 5 0 0 0 10 0V3h-2M8 13v2a5 5 0 0 0 10 0v-3M18 7a2.5 2.5 0 1 0 .1 0Z',
  Lankideak:'M2 20v-1a6 6 0 0 1 12 0v1M8 3a4 4 0 1 0 .01 0M16 4a3.5 3.5 0 0 1 0 7m1 3a6 6 0 0 1 5 6',
  Esaldiak:'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4zM7 8h10M7 12h6',
  mix:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3'
};
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
const btn=(a,t,cl='',selected)=>'<button data-act="'+a+'" class="'+cl+'"'+(typeof selected==='boolean'?' aria-pressed="'+selected+'"':'')+'>'+t+'</button>';
const portrait=(g,cl)=>'<span class="portrait '+cl+'" aria-hidden="true" style="background-position:'+((g%3)*50)+'% '+(Math.floor(g/3)*50)+'%"></span>';
function speakerBox(g,name,line){
 const patient=[stories[g].name,'Leire','Oier'].includes(name);
 const face=patient?portrait(g,'face'):'<span class="staff" aria-hidden="true">'+ico(name.includes('Medikua')?'Medikuntza':'Lankideak')+'</span>';
 return '<div class="speakerBox">'+face+'<div class="bubble"><div class="name">'+name+'</div>'+line+'</div></div>'
}
const say=(name,line)=>speakerBox(cases[idx].story,name,line);
const shuffle=items=>{const a=[...items];for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const newRun=c=>({i:0,past:[],miss:[],repair:null,hints:[],show:false,phase:'play',again:false,order:c.steps.map(step=>shuffle(step.choices.map((_,n)=>n)))});
const newPuzzle=story=>({answers:story.fields.map(()=>null),solved:false,feedback:''});
const runs=session.runs??cases.map(newRun),puzzles=session.puzzles??stories.map(newPuzzle);
const colors=['#d9f3ea','#ffe7c9','#e2ebff','#f8dfeb','#e9edc9','#fae4e6','#f8e9be','#d5ecdf','#dee9fa'];
const areas=['Guztiak','Harrera','Telefonoa','Erizaintza','Medikuntza','Lankideak','Fisioterapia'];
const group=g=>cases.flatMap((c,n)=>c.story===g?[n]:[]);
const saved=session.saved??new Set();
let page='home',area=0,idx=18,conceal=false,showChoices=true,previous=null;
const ready=g=>group(g).every(n=>runs[n].i===3);
const starred=n=>btn('star:'+n,ico('star')+(saved.has(n)?'Gordeta':'Gorde esaldia'),'star',saved.has(n));
const matches=n=>!area||cases[n].area===areas[area];
const active=n=>runs[n].i>0||runs[n].miss.length>0;
const lineFor=(c,s)=>s.i>0&&c.steps[s.i].variant&&s.past[s.i-1].choice===0?c.steps[s.i].variant:c.steps[s.i].line;
function storyCard(g,inside=false){
 const v=stories[g],ids=group(g),visible=ids.filter(n=>inside||matches(n));
 if(!visible.length)return '';
 let html='<article class="story" style="--wash:'+colors[g]+'"><div class="intro">'+portrait(g,'cover')+'<div class="idtext"><div class="name">'+v.name+'<span class="meter" aria-hidden="true">'+ids.map(n=>'<i class="'+(runs[n].i===3?'fill':'')+'"></i>').join('')+'</span></div><h3>'+v.title+'</h3><p>'+v.desc+'</p></div></div><div class="storylinks">';
 for(const n of visible){
   const c=cases[n],s=runs[n],done=s.i===3;
   html+=btn('scene:'+n,'<span class="pic">'+ico(done?'ok':c.area)+'</span><span><small>'+(c.incident?'Ezustean · ':'')+c.area+(done?' · Eginda':active(n)?' · Jarraitu':'')+'</small>'+c.title+'</span>'+ico('chev'),'storylink'+(c.incident?' incident':'')+(inside&&idx===n&&page==='play'?' chosen':'')+(done?' done':''));
 }
 if(ready(g))html+=btn('memo:'+g,ico(puzzles[g].solved?'ok':'Esaldiak')+(puzzles[g].solved?'Itxiera ikusi':'Azken erronka'),'storylink ready');
 return html+'</div></article>'
}
function filters(){
 return '<div class="filters" role="group" aria-label="Laneko egoerak">'+areas.map((a,n)=>btn('filter:'+n,ico(a)+a,'',area===n)).join('')+'</div>';
}
// Remember the self-assessment. Never store or render user text as HTML.
let practice=session.practice||null;
const revisit=session.revisit||new Set();
function startPractice(review=false){
 const ids=review?[...revisit]:shuffle(cases.map((_,n)=>n).filter(matches)).slice(0,3);
 if(!ids.length)return;
 practice={ids,i:0,shown:false,again:[],review};
 page='practice';
}
function practiceView(){
 const q=practice,id=q.ids[q.i],c=cases[id];
 const head='<div class="smallhead">'+btn('home',ico('back')+' Itzuli','plain')+'<span class="count">Zure hitzekin · '+Math.min(q.i+1,q.ids.length)+' / '+q.ids.length+'</span></div>';
 if(!c)return head+'<section class="shift-panel appear"><div class="eyebrow">Saioa amaituta</div><h2>'+(q.again.length?'Landu berriro zalantzak':'Primeran!')+'</h2>'+
   q.ids.map(k=>'<div class="donebox"><small>'+cases[k].area+' · '+(q.again.includes(k)?'Berrikusteko':'Ondo moldatu naiz')+'</small><p>'+cases[k].model+'</p></div>').join('')+
   (revisit.size?btn('rehearse','Berrikusi zailenak','primary'):'')+btn('freshPractice','Beste txanda bat','plain')+btn('home','Itzuli','plain')+'</section>';
 return head+'<section class="shift-panel appear"><div class="eyebrow">'+c.area+' · '+c.role+'</div><h2>'+c.title+'</h2>'+
   speakerBox(c.story,stories[c.story].name,c.transfer)+
   '<label for="ownLine"><b>Zer esango zenuke?</b></label><p class="note">Esan ozen edo idatzi hemen. Ez erabili benetako datu pertsonalik.</p>'+
   '<textarea id="ownLine" maxlength="300" rows="3" autocomplete="off" spellcheck="false" placeholder="Zure erantzuna…"></textarea>'+
   (!q.shown?btn('compare','Alderatu bi adibiderekin','primary'):
    '<div class="donebox" role="status"><div class="eyebrow">Bi aukera</div><p>'+c.model+'</p><p>'+c.alt+'</p></div>'+
    '<p class="note">Esanahi bera eman duzu? Argi geratu da hurrengo urratsa?</p>'+
    btn('confident','Ondo moldatu naiz '+ico('go'),'primary')+btn('revisit','Berriro landu nahi dut','plain')+starred(id))+'</section>';
}
function home(){
 const open=cases.map((c,n)=>n).filter(n=>runs[n].phase!=='done');
 const onShift=shift&&shift.round<shift.ids.length,rem=revision.size;
 const unfinished=(open.includes(idx)&&active(idx))?idx:open.find(active);
 const faces=onShift?shift.ids.map(k=>drills[k].g):nextTurn.map(k=>drills[k].g);
 const instruction=onShift?drills[shift.ids[shift.round]].title:'Aurkitu tarte bat agendan, zuzendu ohar bat eta utzi mezua lankideari.';
 const resume=unfinished!==undefined?btn('scene:'+unfinished,portrait(cases[unfinished].story,'thumb')+'<span><small>Jarraitu elkarrizketari</small>'+cases[unfinished].title+'</span>'+ico('go'),'storylink resume'):'';
 return '<section class="banner turn"><div class="invitation"><div class="eyebrow">Gasteiz · Osasun-zentroan</div><h1>'+(onShift&&shift.review?'Berrikuspena':onShift&&shift.call?'Aneren deia':'Txanda laburra')+'</h1><p>'+instruction+'</p>'+
 '<div class="turnButtons">'+btn(onShift?'resumeShift':'start',(onShift?'Jarraitu · '+(shift.round+1)+' / '+shift.ids.length:seenDrills.size?'Beste txanda bat':'Hasi txanda')+ico('go'),'quick')+
 (!onShift?btn('call',ico('Telefonoa')+' Aneren deia','review'):'')+
 btn('duo',ico('Lankideak')+(pair&&pair.phase!==3?' Binaka · Jarraitu':' Binaka'),'review duoBtn')+
 (!onShift&&rem?btn('review','Berrikusi zailenak · '+Math.min(3,rem),'review'):'')+'</div></div><div class="photos" aria-hidden="true">'+faces.map((g,k)=>portrait(g,'photo')).join('')+'</div></section>'+resume+
 '<section id="catalogue" tabindex="-1"><div class="lead"><h2>Non ari zara gaur?</h2>'+btn('mix',ico('mix')+' Ausaz','plain')+'</div>'+filters()+
 '<div class="ownPractice">'+btn('practice',ico('Esaldiak')+' Zure hitzekin'+(practice&&practice.i<practice.ids.length?' · Jarraitu':''),'plain')+
 (revisit.size?btn('rehearse','Berrikusi zailenak · '+revisit.size,'plain'):'')+'</div>'+
 '<div class="directory">'+[6,7,8,0,1,2,3,4,5].map(g=>storyCard(g)).join('')+'</div></section>';
}
let savedOnly=false,searchText='';
if(session.runs){
 ({area,idx,conceal,shift,seenDrills,revision,nextTurn,pair,duoQueue}=session);
 showChoices=session.showChoices??!conceal;
 page=session.page??'home';previous=session.previous??null;savedOnly=session.savedOnly??false;
}
const fold=t=>t.trim().toLocaleLowerCase('eu').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function phraseCards(){
 const words=fold(searchText).split(/\s+/);
 const list=cases.map((c,n)=>n).filter(n=>{
  const c=cases[n];
  if(!matches(n)||(savedOnly&&!saved.has(n)))return false;
  const hay=fold([stories[c.story].name,c.title,c.area,c.role,c.phrase,c.why,c.transfer,c.model,c.alt].join(' '));
  return words.every(w=>hay.includes(w))
 }).sort((a,b)=>Number(saved.has(b))-Number(saved.has(a)));
 if(!list.length)return '<p class="empty">'+(savedOnly&&!saved.size?'Ez duzu esaldirik gorde. Sakatu izarra esaldi bat gordetzeko.':'Ez dago bat datorren esaldirik.')+' '+btn('clear','Ikusi guztiak','plain')+'</p>';
 return list.map(n=>{const c=cases[n];return '<article class="phraseCard"><div class="name">'+ico(c.area)+c.role+'</div><h3>'+c.phrase+'</h3><p class="note">'+c.why+'</p><details><summary class="summary">Antzeko egoera bat</summary><div class="quote"><p>'+c.transfer+'</p><p><b>'+c.model+'</b></p><p>'+c.alt+'</p></div></details><div class="aux">'+starred(n)+btn('scene:'+n,'Egoerara '+ico('go'),'mini')+'</div></article>'}).join('')
}
function phrases(){
 return '<div class="smallhead">'+btn('return',ico('back')+' Itzuli','plain')+'<span class="count">'+saved.size+' gordeta saio honetan</span></div><h1>Laneko esaldiak</h1><div class="search"><input id="lookup" autocomplete="off" spellcheck="false" type="search" aria-label="Bilatu esaldia" placeholder="Bilatu hitza, izena edo egoera…">'+btn('only',ico('star')+' Gordetakoak','star',savedOnly)+'</div>'+filters()+'<div class="directory" id="results" aria-live="polite">'+phraseCards()+'</div>'
}
const input=event=>{if(event.target.id==='lookup'){searchText=event.target.value;$('results').innerHTML=phraseCards()}};
function play(){
 const c=cases[idx],s=runs[idx],g=c.story,step=c.steps[s.i],last=s.past.at(-1),person=step?.speaker||c.speaker;
 let out='<div class="split"><div class="eyebrow">'+c.role+'</div><div class="tracker"><span>'+(s.i===3?'Eginda':(s.i+1)+' / 3')+'</span><div class="timeline" aria-hidden="true">'+c.steps.map((q,j)=>'<i class="'+(j<=s.i?'active':'')+'"></i>').join('')+'</div></div></div>';
 if(s.phase==='play'){
   out+='<h2>'+c.title+'</h2><div class="brief">'+(step.info||c.info)+'</div>';
   if(s.repair){
    const o=s.repair;
    out+='<p class="bubble own"><b>Zu</b> · '+o[0]+'</p>'+say(step.answerer||person,o[1])+'<p class="branch" role="status"><b>Argitu dezagun.</b> '+o[2]+'</p><details><summary class="summary">Lehen esandakoa</summary><p class="note">'+lineFor(c,s)+'</p></details>'
   }else{
     if(last)out+='<p class="bubble own"><b>Zu</b> · '+last.say+'</p>';
     out+=say(person,(last?last.response+' ':'')+lineFor(c,s));
   }
   out+='<div class="tips"><h3>'+(s.repair?'Nola argituko duzu?':'Zer esango duzu?')+'</h3>'+btn('hint',s.show?'Ezkutatu pista':'Pista','plain')+'</div>';
   if(s.show)out+='<p class="hint" role="status">'+step.hint+'</p>';
   if(!showChoices)out+='<div class="keep">Pentsatu zure erantzuna, eta alderatu aukerekin.</div>'+btn('reveal','Ikusi aukerak','primary');
   else{
    const options=s.order[s.i].filter(n=>!s.miss.includes(s.i+':'+n));
    out+='<div class="actions">'+options.map(n=>btn('pick:'+n,'<span>'+step.choices[n][0]+'</span>'+ico('chev'),'choice')).join('')+'</div>';
   }
 }else if(s.phase==='done'){
   out+='<h2>Elkar ulertu duzue!</h2>'+say(last.answerer,last.response)+'<div class="donebox"><div class="eyebrow">Laneko esaldia</div><p>'+c.phrase+'</p><small>'+c.why+'</small></div>';
   out+='<div class="aux">'+starred(idx)+btn('transfer','Zure hitzekin probatu','plain')+'</div>';
   const order=group(g),at=order.indexOf(idx);
   const next=order.slice(at+1).concat(order.slice(0,at)).find(n=>runs[n].phase!=='done');
   if(next===undefined)out+=btn('memo:'+g,(puzzles[g].solved?'Itxiera ikusi':'Azken erronka')+' '+ico('go'),'primary');
   else out+=btn('scene:'+next,'Jarraitu · '+cases[next].title+' '+ico('go'),'primary');
   const related=cases.findIndex((v,n)=>n!==idx&&v.area===c.area&&runs[n].phase!=='done');
   out+='<div class="aux">'+btn('repeat:'+idx,'Berriz jokatu','plain')+(related>=0?btn('scene:'+related,c.area+' · Beste egoera bat','plain'):'')+'</div>'
 }else{
   out+='<h2>Orain, zure hitzekin</h2><div class="bubble">'+c.transfer+'</div><p class="note">Pentsatu nola erantzungo zenukeen. Ez dago esateko modu bakarra.</p>';
   if(!s.seen)out+=btn('model','Ikusi bi adibide','primary');
   else out+='<div class="donebox"><div class="eyebrow">Bi aukera</div><p>'+c.model+'</p><small>'+c.alt+'</small></div>'+starred(idx);
   out+=btn('backToEnd','Itzuli elkarrizketara','plain')
 }
 if(s.past.length)out+='<details><summary class="summary">Elkarrizketa berrikusi</summary>'+s.past.map((p,x)=>'<div class="quote"><p><b>'+p.person+'</b> · '+p.prompt+'</p><p><b>Zu</b> · '+p.say+'</p><p><b>'+p.answerer+'</b> · '+p.response+'</p>'+c.steps[x].choices.filter((o,k)=>o[1]===true&&k!==p.choice).map(o=>'<p class="also"><b>Beste aukera bat</b> · '+o[0]+'</p>').join('')+'</div>').join('')+'</details>';
 return out
}
function memo(){
 const g=cases[idx].story,s=puzzles[g],v=stories[g];
 let out='<div class="eyebrow">Azken erronka · '+v.name+'</div><h2>'+(s.solved?'Ondo lotu duzu istorioa!':'Zer adostu duzue?')+'</h2>';
 if(s.solved){
  out+=say(v.speaker,v.closing)+'<div class="donebox"><div class="eyebrow">Gogoratzeko</div>'+group(g).map(n=>'<p style="font-size:18px">'+cases[n].phrase+'</p>').join('')+'</div>';
  const following=stories.findIndex((v,j)=>!puzzles[j].solved);
  if(following>=0){const target=group(following).find(n=>runs[n].phase!=='done');out+=btn(target===undefined?'memo:'+following:'scene:'+target,'Hurrengoa · '+stories[following].name+' '+ico('go'),'primary')}
  else out+='<p class="keep">Istorio guztiak osatu dituzu. Aukeratu gaur lanean erabili nahi duzun esaldi bat.</p>'+btn('phrases','Ikusi esaldiak','primary');
  out+=btn('rematch','Errepikatu azken erronka','plain');
 }else{
  out+=say(v.speaker,v.request);
  out+=v.fields.map((f,j)=>'<section role="group" aria-label="'+f.name+'"><h3>'+f.name+'</h3><div class="options">'+f.values.map((t,k)=>btn('set:'+j+':'+k,t,'',s.answers[j]===k)).join('')+'</div></section>').join('');
  out+=(s.feedback?'<p class="branch" role="status">'+s.feedback+'</p>':'')+btn('check','Egiaztatu','primary');
 }
 return out
}
function draw(focus=true){
 const g=cases[idx].story;
 $('switcher').innerHTML=btn('home',ico('Guztiak')+'Egoerak','',page==='home')+btn('phrases',ico('Esaldiak')+'Esaldiak','',page==='phrases');
 main.innerHTML=page==='practice'?practiceView():page==='home'?home():page==='shift'?shiftView():page==='duo'?pairView():page==='phrases'?phrases():'<div class="smallhead">'+btn('home',ico('back')+' Egoerak','plain')+(page==='play'&&runs[idx].phase==='play'?btn('conceal',conceal?'Aukerak beti erakutsi':'Aukerak ezkutatu','',conceal):btn('phrases','Esaldiak '+ico('Esaldiak'),'plain'))+'</div><div class="player">'+storyCard(g,true)+'<section class="appear" id="stage" tabindex="-1" aria-label="Elkarrizketa">'+(page==='memo'?memo():play())+'</section></div>';
 if(page==='phrases')$('lookup').value=searchText;
 if(focus){main.focus({preventScroll:true});root.host.scrollIntoView({block:'start'})}
}
function act(cmd){
 const [action,a,b]=cmd.split(':'),n=Number(a),j=Number(b),c=cases[idx],s=runs[idx],g=c.story,m=puzzles[g];
 const draft=page==='practice'&&['compare','star'].includes(action)?$('ownLine').value:'';
 let keep=false;
 if(s.phase==='transfer'&&['home','scene','memo'].includes(action))s.phase='done';
 if(action==='home'){if(page==='phrases')area=previous?.area||0;page='home';previous=null}
 else if(action==='phrases'){if(page!=='phrases'){previous={page,area};area=0;page='phrases'}}
 else if(action==='return'){page=previous?.page||'home';area=previous?.area||0;previous=null}
 else if(action==='duo'){if(!pair||pair.phase===3)newDuo();else page='duo'}
 else if(action==='duonext')newDuo();
 else if(action==='private')pair.phase=0;
 else if(action==='handover'||action==='askagain')pair.phase=1;
 else if(action==='duohint'){pair.help=!pair.help;keep=true}
 else if(action==='heard')pair.phase=2;
 else if(action==='write'){if(n===0)pair.phase=3;else pair.miss.push(n)}
 else if(action==='practice'&&practice&&practice.i<practice.ids.length){practice.shown=false;page='practice'}
 else if(action==='practice'||action==='freshPractice'||action==='rehearse')startPractice(action==='rehearse');
 else if(action==='compare')practice.shown=true;
 else if(action==='confident'||action==='revisit'){
   const k=practice.ids[practice.i];
   if(action==='revisit'){revisit.add(k);practice.again.push(k)}else revisit.delete(k);
   practice.i++;practice.shown=false;
 }
 else if(action==='call')startShift(false,true);
 else if(action==='start')startShift();
 else if(action==='review')startShift(true);
 else if(action==='resumeShift')page='shift';
 else if(['more','slot','part','replace','tile','verify'].includes(action)){playDrill(action,n);keep=!shift.solved&&action!=='more'}
 else if(action==='only'){savedOnly=!savedOnly;keep=true}
 else if(action==='clear'){area=0;savedOnly=false;searchText=''}
 else if(action==='filter'){area=n;keep=true}
 else if(action==='star'){saved.has(n)?saved.delete(n):saved.add(n);keep=true}
 else if(action==='mix'){const pool=cases.map((_,i)=>i).filter(matches),free=pool.filter(x=>runs[x].phase!=='done');const pick=shuffle(free.length?free:pool)[0];return act((free.length?'scene:':'repeat:')+pick)}
 else if(action==='scene'||action==='repeat'){
   if(action==='repeat'){runs[n]=newRun(cases[n]);puzzles[cases[n].story]=newPuzzle(stories[cases[n].story])}
   if(page==='phrases'){area=previous?.area||0;previous=null}
   idx=n;page='play';showChoices=!conceal
 }else if(action==='conceal'){conceal=!conceal;showChoices=!conceal;keep=true}
 else if(action==='reveal'){showChoices=true}
 else if(action==='hint'){s.show=!s.show;if(!s.hints.includes(s.i))s.hints.push(s.i);keep=true}
 else if(action==='pick'){
   const t=c.steps[s.i],o=t.choices[n];s.show=false;
   if(o[1]===true){
    s.past.push({person:t.speaker||c.speaker,prompt:lineFor(c,s),choice:n,say:o[0],response:o[2],answerer:t.answerer||t.speaker||c.speaker});
    s.i++;s.repair=null;showChoices=!conceal;
    if(s.i===3)s.phase='done'
   }else{s.miss.push(s.i+':'+n);s.repair=o}
 }else if(action==='transfer'){s.phase='transfer';s.seen=false}
 else if(action==='model')s.seen=true;
 else if(action==='backToEnd')s.phase='done';
 else if(action==='memo'){if(!ready(n))return;idx=group(n).at(-1);page='memo'}
 else if(action==='set'){m.answers[n]=j;m.feedback='';keep=true}
 else if(action==='check'){
   const miss=stories[g].fields.findIndex((v,k)=>m.answers[k]!==v.ok);
   if(miss<0)m.solved=true;
   else{m.feedback=m.answers.includes(null)?'Aukeratu erantzun bat atal bakoitzean.':stories[g].fields[miss].feedback;keep=true}
 }else if(action==='rematch'){puzzles[g]=newPuzzle(stories[g])}
 draw(!keep);
 // Save only scripted choices and navigation. Never collect the player's own words.
 onProgress({practice,revisit,runs,puzzles,saved,area,idx,conceal,shift,seenDrills,revision,nextTurn,pair,duoQueue,page,previous,showChoices,savedOnly});
 if(draft)$('ownLine').value=draft;
 if(action==='compare')root.querySelector('.donebox')?.scrollIntoView({block:'nearest'});
 if(keep){
   const target=root.querySelector('[data-act="'+cmd+'"]');
   if(!target&&page==='phrases')$('lookup').focus({preventScroll:true});
   if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
   if(action==='check'||(page==='shift'&&shift.error))root.querySelector('.branch')?.scrollIntoView({block:'nearest'});
 }
}
const click=event=>{const target=event.target.closest('button[data-act]');if(target)act(target.dataset.act)};
$('about').onclick=()=>$('dialog').showModal();
root.addEventListener('input',input);
root.addEventListener('click',click);
draw(false);
return ()=>{
 root.removeEventListener('click',click);
 root.removeEventListener('input',input);
 Object.assign(session,{practice,revisit,runs,puzzles,saved,area,idx,conceal,shift,seenDrills,revision,nextTurn,pair,duoQueue});
};
}
