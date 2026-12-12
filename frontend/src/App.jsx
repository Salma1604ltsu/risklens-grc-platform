import {Link,Route,Routes,useLocation,useNavigate} from "react-router-dom";
import {getDashboard,getMe,login,logout,register,token} from "./api";
import {useEffect,useState} from "react";

const nav=["Dashboard","Assets","Risk Register","Compliance","Controls","Evidence","Remediation","Reports","Audit Logs"];

function Login(){
  const n=useNavigate(),location=useLocation();
  const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState("");
  const success=location.state?.registered;
  async function submit(e){e.preventDefault();setError("");try{await login(email,password);n("/")}catch(x){setError(x.message)}}
  return <div className="login-page"><form className="login-card" onSubmit={submit}>
    <div className="brand center">Risk<span>Lens</span><small>GRC PLATFORM</small></div>
    <h1>Sign in</h1><p className="muted">Access your cybersecurity GRC workspace.</p>
    {success&&<div className="success">Registration successful. Sign in with your new account.</div>}
    <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
    <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/>
    </label>{error&&<div className="error">{error}</div>}<button>Sign in</button>
    <p className="auth-link">Don't have an account? <Link to="/register">Create account</Link></p>
  </form></div>
}

function Register(){
  const n=useNavigate(),[name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false);
  async function submit(e){
    e.preventDefault();setError("");
    if(password!==confirm){setError("Passwords do not match");return}
    setLoading(true);
    try{await register(name,email,password);n("/login",{state:{registered:true}})}catch(x){setError(x.message)}finally{setLoading(false)}
  }
  return <div className="login-page"><form className="login-card" onSubmit={submit}>
    <div className="brand center">Risk<span>Lens</span><small>GRC PLATFORM</small></div>
    <h1>Create account</h1><p className="muted">Create your RiskLens GRC analyst account.</p>
    <label>Full name<input type="text" value={name} onChange={e=>setName(e.target.value)} minLength="2" required/></label>
    <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
    <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength="8" required/></label>
    <label>Confirm password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength="8" required/></label>
    {error&&<div className="error">{error}</div>}
    <button disabled={loading}>{loading?"Creating account...":"Create account"}</button>
    <p className="auth-link">Already have an account? <Link to="/login">Sign in</Link></p>
  </form></div>
}

function Dashboard(){const[d,setD]=useState(null);useEffect(()=>{getDashboard().then(setD).catch(()=>setD(false))},[]);if(d===false)return <p role="alert">Dashboard unavailable. Please reload.</p>;const c=d?[["Assets",d.assets.total],["Open Risks",d.risks.open],["Critical Risks",d.risks.critical],["Compliance",d.compliance.assessment_rate_percent+"%"],["Pending Evidence",d.evidence.pending_review],["Overdue Remediation",d.remediation.overdue]]:[];return <section><h1>GRC Dashboard</h1><p className="muted">Live cybersecurity risk and compliance posture.</p><div className="grid">{c.map(([l,v])=><div className="card" key={l}><span>{l}</span><strong>{v}</strong></div>)}</div><div className="panel"><h2>Risk Posture</h2>{d?<p>Critical {d.risks.critical} · High {d.risks.high} · Medium {d.risks.medium} · Low {d.risks.low}</p>:<p className="muted">Loading live metrics...</p>}</div></section>}
const modules = {
  Assets: ["assets", "name asset_type owner criticality description"],
  "Risk Register": ["risks", "title asset_id likelihood impact owner treatment description"],
  Compliance: ["compliance/requirements", "framework requirement_id title status notes"],
  Controls: ["compliance/controls", "control_id name framework owner status description"],
  Evidence: ["evidence", "name evidence_type reference uploaded_by status"],
  Remediation: ["remediations", "risk_id action owner due_date status"],
  Reports: ["reports/risk-compliance"],
  "Audit Logs": ["audit/logs"]
};
const label = key => key.replaceAll("_"," ").replace(/^./, c => c.toUpperCase());
function Records({rows}){
  if (!rows.length) return <p>No records yet.</p>;
  const keys = Array.from(new Set(rows.flatMap(Object.keys)));
  return <div style={{overflowX:"auto"}}><table style={{width:"100%",textAlign:"left",borderSpacing:12}}>
    <thead><tr>{keys.map(k=><th key={k}>{label(k)}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={row.id ?? i}>{keys.map(k=>
      <td key={k}>{typeof row[k]==="object" ? JSON.stringify(row[k] ?? "—") : String(row[k] ?? "—")}</td>
    )}</tr>)}</tbody>
  </table></div>
}
function Workspace({title,role}){
  const [path,fields]=modules[title];
  const analyst=role==="analyst";
  const own=analyst && title==="Audit Logs";
  const url=(import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/,"")+"/api/v1/"+(own?"audit/my-activity":path);
  const canAdd=fields && (["admin","grc_manager"].includes(role) || (analyst && !["Compliance","Controls"].includes(title)));
  const [data,setData]=useState(null), [error,setError]=useState(""), [saving,setSaving]=useState(false);
  const [revision,refresh]=useState(0), [query,search]=useState("");
  async function request(options){
    const res=await fetch(url,{...options,headers:{Authorization:"Bearer "+token(),"Content-Type":"application/json"}});
    const value=await res.json().catch(()=>null);
    if(!res.ok || value===null){
      const detail=value?.detail;
      throw new Error(res.status===403?"Your role does not have access to this report.":Array.isArray(detail)?detail.map(x=>x.loc.at(-1)+": "+x.msg).join(", "):String(detail || "Request failed ("+res.status+")"));
    }
    return value;
  }
  useEffect(()=>{
    const controller=new AbortController();
    setError("");setData(null);
    request({signal:controller.signal}).then(setData).catch(e=>{if(!controller.signal.aborted)setError(e.message)});
    return ()=>controller.abort();
  },[url,revision]);
  async function save(e){
    e.preventDefault();
    const form=e.currentTarget, body={};
    for(const [k,v] of new FormData(form)) if(v.trim()) body[k]=form.elements.namedItem(k).type==="number"?Number(v):v.trim();
    setSaving(true);setError("");
    try{await request({method:"POST",body:JSON.stringify(body)});form.reset();refresh(v=>v+1)}
    catch(e){setError(e.message)}
    finally{setSaving(false)}
  }
  return <section><h1>{own?"My audit activity":title}</h1>
    {canAdd && <details className="panel"><summary style={{cursor:"pointer"}}>Add record</summary>
      <form onSubmit={save}><div className="grid">{fields.split(" ").map(k=>{
        const score=["criticality","likelihood","impact"].includes(k);
        const optional=["description","notes","status","due_date","treatment"].includes(k);
        return <label key={k}>{label(k)}{optional?" (optional)":score?" (1–5)":""}
          <input name={k} required={!optional} type={score||["asset_id","risk_id"].includes(k)?"number":k==="due_date"?"date":"text"} min={1} max={score?5:undefined}/>
        </label>
      })}</div><button disabled={saving}>{saving?"Saving…":"Save record"}</button></form>
    </details>}
    <div className="panel"><button onClick={()=>refresh(v=>v+1)}>Refresh</button>
      {error && <p role="alert" className="error">{error}</p>}
      {!error && !data && <p>Loading…</p>}
      {Array.isArray(data)?<><input aria-label="Filter records" placeholder="Filter records" value={query} onChange={e=>search(e.target.value)}/>
        <Records rows={data.filter(row=>JSON.stringify(row).toLowerCase().includes(query.toLowerCase()))}/></>:
        data && Object.entries(data).map(([k,v])=><div key={k}><h2>{label(k)}</h2><Records rows={Array.isArray(v)?v:[v]}/></div>)}
    </div></section>
}
function Protected(){const n=useNavigate(),[u,setU]=useState(null);useEffect(()=>{if(!token())return n("/login");getMe().then(setU).catch(()=>{logout();n("/login")})},[]);if(!u)return <div className="loading">Loading...</div>;return <div className="app"><aside><div className="brand">Risk<span>Lens</span><small>GRC PLATFORM</small></div><nav>{nav.filter(x=>x!=="Reports"||u.role!=="analyst").map(x=><Link key={x} to={x==="Dashboard"?"/":"/"+x.toLowerCase().replaceAll(" ","-")}>{x}</Link>)}</nav><button className="logout" onClick={()=>{logout();n("/login")}}>Sign out</button></aside><main><header><div><b>Risk Management & Compliance</b><small>Enterprise GRC workspace</small></div><div className="user">{u.role.toUpperCase().replace("_"," ")}</div></header><Routes><Route path="/" element={<Dashboard/>}/>{nav.slice(1).map(x=><Route key={x} path={"/"+x.toLowerCase().replaceAll(" ","-")} element={<Workspace key={x} title={x} role={u.role}/>}/>)}</Routes></main></div>}
export default function App(){return <Routes><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="*" element={<Protected/>}/></Routes>}
