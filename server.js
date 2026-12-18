const express=require('express'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const app=express();app.use(express.json());
const FILE=path.join(__dirname,'data.json');
const PASS=process.env.ADMIN_PASSWORD||'changeme';
const SECRET=process.env.SECRET||PASS+'-s';
let db={settings:{discord:'https://discord.gg/smwnnuNSrD',tebex:''},players:[],staff:[],resources:[]};
try{db={...db,...JSON.parse(fs.readFileSync(FILE))}}catch{}
const save=()=>fs.writeFile(FILE,JSON.stringify(db),()=>{});
const sign=t=>crypto.createHmac('sha256',SECRET).update(t).digest('hex');
const auth=(req,res,next)=>{const[e,s]=(req.headers.authorization||'').slice(7).split('.');
  if(e&&s&&+e>Date.now()&&s===sign(e))return next();res.sendStatus(401)};
app.post('/api/login',(req,res)=>{
  if(req.body.password!==PASS)return setTimeout(()=>res.sendStatus(401),600);
  const e=String(Date.now()+12*36e5);res.json({token:e+'.'+sign(e)})});
app.get('/api/public',(q,r)=>r.json(db.settings));
app.get('/api/data',auth,(q,r)=>r.json(db));
app.put('/api/settings',auth,(q,r)=>{db.settings={discord:String(q.body.discord||''),tebex:String(q.body.tebex||'')};save();r.json(db.settings)});
const ok=c=>['players','staff','resources'].includes(c);
app.post('/api/:c',auth,(q,r)=>{if(!ok(q.params.c))return r.sendStatus(404);
  const it={...q.body,id:crypto.randomUUID(),date:new Date().toISOString()};db[q.params.c].push(it);save();r.json(it)});
app.put('/api/:c/:id',auth,(q,r)=>{if(!ok(q.params.c))return r.sendStatus(404);
  const i=db[q.params.c].findIndex(x=>x.id===q.params.id);if(i<0)return r.sendStatus(404);
  db[q.params.c][i]={...db[q.params.c][i],...q.body,id:q.params.id};save();r.json(db[q.params.c][i])});
app.delete('/api/:c/:id',auth,(q,r)=>{if(!ok(q.params.c))return r.sendStatus(404);
  db[q.params.c]=db[q.params.c].filter(x=>x.id!==q.params.id);save();r.sendStatus(204)});
['index.html','admin.html','style.css','logo.png','y2k.png'].forEach(f=>app.get(f==='index.html'?['/','/index.html']:'/'+f,(q,r)=>r.sendFile(path.join(__dirname,f))));
app.listen(process.env.PORT||3000,()=>console.log('OK'));
