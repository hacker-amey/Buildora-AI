const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 4000;
const FRONTEND = path.resolve(__dirname, '..', 'frontend');
const projects = new Map();
const builds = new Map();

function uid(){ return crypto.randomBytes(5).toString('hex'); }
function now(){ return new Date().toISOString(); }
function json(res, code, data){
  const body = JSON.stringify(data);
  res.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*'});
  res.end(body);
}
function fallback(type){
  const x={
    ecommerce:{businessGoal:'Launch a direct-to-consumer storefront with self-serve checkout.',users:['Shoppers','Store admins'],features:['Product catalog','Cart & checkout','Order history','Inventory admin'],technicalRequirements:['Responsive storefront','Session-based cart','Payment gateway integration'],databaseRequirements:['Products table','Orders table','Users table'],securityRequirements:['PCI-aware checkout','RBAC for admin routes'],deploymentRequirements:['CDN for static assets','Horizontally scalable API']},
    saas:{businessGoal:'Give sales reps a single pipeline to track and close deals.',users:['Sales reps','Sales managers'],features:['Lead capture','Kanban pipeline','Contact log','Win-rate reports'],technicalRequirements:['Real-time pipeline updates','Role-based views'],databaseRequirements:['Leads table','Contacts table','Activity log'],securityRequirements:['Per-tenant data isolation','RBAC'],deploymentRequirements:['Multi-tenant hosting']},
    campus:{businessGoal:'Digitize student records and attendance for the department.',users:['Students','Faculty','Admins'],features:['Student directory','Attendance tracking','Grade records','Analytics dashboard'],technicalRequirements:['Bulk attendance entry','Exportable reports'],databaseRequirements:['Students table','Attendance table','Courses table'],securityRequirements:['FERPA-aware access control'],deploymentRequirements:['Campus SSO readiness']},
    food:{businessGoal:'Connect nearby restaurants with hungry customers in real time.',users:['Customers','Restaurant partners','Delivery riders'],features:['Restaurant discovery','Cart & checkout','Live order tracking','Partner admin'],technicalRequirements:['Real-time order status','Geolocation-aware search'],databaseRequirements:['Restaurants table','Menu items table','Orders table'],securityRequirements:['Payment tokenization','Rider identity checks'],deploymentRequirements:['Low-latency regional deploy']}
  }; return x[type]||x.ecommerce;
}
function classify(text=''){
  const t=text.toLowerCase();
  if(/food|restaurant|delivery|meal|kitchen/.test(t)) return 'food';
  if(/student|college|university|attendance|faculty|campus/.test(t)) return 'campus';
  if(/lead|crm|sales|pipeline|deal|contact/.test(t)) return 'saas';
  return 'ecommerce';
}
function readBody(req){return new Promise((resolve,reject)=>{let b='';req.on('data',c=>{b+=c;if(b.length>1e6) req.destroy();});req.on('end',()=>{try{resolve(b?JSON.parse(b):{})}catch(e){reject(e)}})})}
function serveFile(res,file,type){fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end('Not found');return}res.writeHead(200,{'Content-Type':type});res.end(data)})}
function contentType(file){const ext=path.extname(file);return ({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'}[ext]||'application/octet-stream')}

const server=http.createServer(async (req,res)=>{
  if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});return res.end()}
  const u=new URL(req.url,`http://${req.headers.host||'localhost'}`);
  const p=u.pathname;
  try{
    if(p==='/api/health' && req.method==='GET') return json(res,200,{ok:true,service:'Buildora API',time:now()});
    if(p==='/api/projects' && req.method==='POST'){
      const b=await readBody(req); const type=b.projectType||classify(b.requirement||''); const id=`proj_${uid()}`;
      const project={id,requirement:b.requirement||'',projectType:type,status:'created',createdAt:now(),updatedAt:now(),buildId:null}; projects.set(id,project); return json(res,201,project);
    }
    const mBuild=p.match(/^\/api\/projects\/([^/]+)\/build$/);
    if(mBuild && req.method==='POST'){
      const pr=projects.get(mBuild[1]); if(!pr) return json(res,404,{error:'Project not found'});
      const buildId=`build_${uid()}`; const build={id:buildId,projectId:pr.id,status:'running',stage:'analyze',startedAt:now(),updatedAt:now(),logs:[]};
      build.logs.push({time:now(),level:'info',message:`Build started for ${pr.projectType}`}); builds.set(buildId,build); pr.buildId=buildId; pr.status='building'; pr.updatedAt=now(); return json(res,202,{buildId,projectId:pr.id,status:'running'});
    }
    const m=p.match(/^\/api\/projects\/([^/]+)(?:\/([^/]+))?$/);
    if(m && req.method==='GET'){
      const pr=projects.get(m[1]); if(!pr) return json(res,404,{error:'Project not found'});
      const sub=m[2]; const build=pr.buildId?builds.get(pr.buildId):null;
      if(!sub) return json(res,200,pr);
      if(sub==='agents') return json(res,200,{projectId:pr.id,agents:['Product Manager','System Architect','Frontend Engineer','Backend Engineer','Database Engineer','QA Engineer','Debugging Engineer','Security Engineer','DevOps Engineer','Code Reviewer']});
      if(sub==='logs') return json(res,200,{projectId:pr.id,logs:build?.logs||[]});
      if(sub==='tests') return json(res,200,{projectId:pr.id,suites:{unit:'38/38',integration:'18/18',api:'24/24',security:'12/12',performance:'PASS'}});
      if(sub==='security') return json(res,200,{projectId:pr.id,score:98,openIssues:0});
    }
    const mApprove=p.match(/^\/api\/projects\/([^/]+)\/approve$/);
    if(mApprove && req.method==='POST'){const b=await readBody(req); return json(res,200,{ok:true,projectId:mApprove[1],decision:b.decision||'approved'});}
    const mDeploy=p.match(/^\/api\/projects\/([^/]+)\/deploy$/);
    if(mDeploy && req.method==='POST'){
      const pr=projects.get(mDeploy[1]); if(!pr) return json(res,404,{error:'Project not found'}); pr.status='live'; pr.updatedAt=now(); const slug=({ecommerce:'commercex',saas:'pipelinex',campus:'campusos',food:'foodfleet'})[pr.projectType]||'buildora'; const url=`${u.origin}/product/${slug}?project=${pr.id}`; return json(res,200,{ok:true,status:'live',url});
    }
    if(p==='/api/ai/analyze' && req.method==='POST'){
      const b=await readBody(req); return json(res,200,{mode:'demo',analysis:fallback(classify(b.requirement||''))});
    }
    if(p==='/api/ai/debug' && req.method==='POST'){
      return json(res,200,{mode:'demo',explanation:'Missing null-check before accessing a nested field; add a guard clause and safe default.'});
    }
    if(p.startsWith('/product/')) return serveFile(res,path.join(FRONTEND,'index.html'),'text/html; charset=utf-8');
    let file=path.join(FRONTEND,p==='/'?'index.html':p.slice(1));
    if(!file.startsWith(FRONTEND)) return json(res,403,{error:'Forbidden'});
    if(fs.existsSync(file) && fs.statSync(file).isFile()) return serveFile(res,file,contentType(file));
    return serveFile(res,path.join(FRONTEND,'index.html'),'text/html; charset=utf-8');
  }catch(e){return json(res,500,{error:e.message});}
});
server.listen(PORT,()=>console.log(`Buildora running on http://localhost:${PORT}`));
