import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Boxes, ChefHat, ClipboardList, FileText, Package, ShoppingCart, Sparkles, Wallet } from "lucide-react";
import { Link } from "react-router";
import StatCard from "../components/ui/StatCard";
import { supabase } from "../lib/supabase";
import { errorText, money, numberFormat, dateLabel } from "../lib/format";
import { Notice, StatusPill } from "../components/ui/Workspace";

const quickActions = [
  { title: "Registrar una compra", description: "Agrega materiales recibidos y actualiza costos.", path: "/compras", icon: ShoppingCart, tone: "rose" },
  { title: "Crear una receta", description: "Define ingredientes, cantidades y rendimiento.", path: "/recetas", icon: ChefHat, tone: "sage" },
  { title: "Preparar un producto", description: "Registra producción y consumo de materiales.", path: "/produccion", icon: Package, tone: "amber" },
  { title: "Generar una cotización", description: "Calcula costos y precios para cualquier cantidad.", path: "/cotizaciones", icon: FileText, tone: "plum" },
] as const;
interface Activity {id:number;fecha:string;tipo:string;descripcion:string;cantidad:number;material:string;}
export default function DashboardPage() {
  const [stats,setStats]=useState({materials:0,products:0,quotes:0,orders:0,low:0});
  const [activities,setActivities]=useState<Activity[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);
  useEffect(()=>{let active=true;async function load(){setLoading(true);const[a,b,c,d,e,f]=await Promise.all([
    supabase.from("materiales").select("id",{count:"exact",head:true}).eq("activo",true),
    supabase.from("productos").select("id",{count:"exact",head:true}).eq("activo",true),
    supabase.from("cotizaciones").select("id",{count:"exact",head:true}).in("estado",["borrador","enviada"]),
    supabase.from("pedidos").select("id",{count:"exact",head:true}).in("estado",["confirmado","en_produccion","listo"]),
    supabase.from("v_inventario").select("material_id,existencia_base"),
    supabase.from("movimientos_inventario").select("id,fecha,tipo,cantidad_firmada,descripcion,material_id").order("fecha",{ascending:false}).order("id",{ascending:false}).limit(6),
  ]);const err=a.error??b.error??c.error??d.error??e.error??f.error;if(err){if(active)setError(errorText(err));}else if(active){const inventory=(e.data??[]) as any[];setStats({materials:a.count??0,products:b.count??0,quotes:c.count??0,orders:d.count??0,low:inventory.filter(x=>Number(x.existencia_base)<=0).length});const materialsResult=await supabase.from("materiales").select("id,nombre").in("id",(f.data??[]).map((x:any)=>Number(x.material_id)));const names=new Map((materialsResult.data??[]).map((m:any)=>[Number(m.id),m.nombre]));setActivities((f.data??[]).map((x:any)=>({id:x.id,fecha:x.fecha,tipo:x.tipo,descripcion:x.descripcion??"Movimiento de inventario",cantidad:Number(x.cantidad_firmada),material:names.get(Number(x.material_id))??`Material #${x.material_id}`})));}if(active)setLoading(false);}void load();return()=>{active=false;};},[]);
  return (
    <div className="dashboard-page">
      {error?<Notice kind="warning">No fue posible cargar todos los indicadores: {error}</Notice>:null}
      <section className="welcome-panel">
        <div className="welcome-content">
          <div className="welcome-kicker"><Sparkles size={14}/> TU ESPACIO DE TRABAJO</div>
          <h2>Las buenas ideas<br/>también necesitan <em>organización.</em></h2>
          <p>Administra recetas, materiales, producción y ventas desde un espacio diseñado para acompañar el crecimiento de Minerqel's.</p>
          <div className="welcome-actions"><Link className="button button--light" to="/cotizaciones">Crear cotización <ArrowUpRight size={16}/></Link><Link className="welcome-text-link" to="/inventario">Consultar inventario <ArrowRight size={15}/></Link></div>
        </div>
        <div className="welcome-art" aria-hidden="true"><div className="art-circle art-circle--one"/><div className="art-circle art-circle--two"/><div className="art-stamp"><span>HECHO CON</span><strong>♡</strong><span>DETALLE</span></div><div className="art-cake"><div className="cake-top"><span/><span/><span/></div><div className="cake-layer cake-layer--top"/><div className="cake-layer cake-layer--bottom"/><div className="cake-plate"/></div><div className="art-spark art-spark--one">✳</div><div className="art-spark art-spark--two">✧</div></div>
      </section>
      <section className="dashboard-section">
        <div className="section-heading-row"><div><span className="section-eyebrow">VISTA GENERAL</span><h2 className="section-title">Tu negocio de un vistazo</h2></div><span className="data-state"><span className="data-state-dot"/>{loading?"Consultando Supabase":"Datos de Supabase"}</span></div>
        <div className="stats-grid">
          <StatCard label="Materiales activos" value={loading?"…":numberFormat(stats.materials,0)} note={`${stats.low} con existencia cero o negativa`} icon={Package} accent="rose"/>
          <StatCard label="Productos activos" value={loading?"…":numberFormat(stats.products,0)} note="Catálogo de productos" icon={Boxes} accent="sage"/>
          <StatCard label="Cotizaciones abiertas" value={loading?"…":numberFormat(stats.quotes,0)} note="Borradores y enviadas" icon={FileText} accent="amber"/>
          <StatCard label="Pedidos por entregar" value={loading?"…":numberFormat(stats.orders,0)} note="Confirmados, producción o listos" icon={ClipboardList} accent="plum"/>
        </div>
        <p className="dashboard-disclaimer">Los indicadores muestran conteos actuales. Las existencias se consultan desde la vista v_inventario.</p>
      </section>
      <section className="dashboard-lower-grid">
        <div className="dashboard-panel quick-panel"><div className="panel-heading"><div><span className="section-eyebrow">ACCESOS DIRECTOS</span><h2 className="section-title">¿Qué necesitas hacer?</h2></div><span className="panel-heading-icon"><Wallet size={18}/></span></div><div className="quick-actions-grid">{quickActions.map(action=>{const Icon=action.icon;return <Link className="quick-action" to={action.path} key={action.title}><span className={`quick-action-icon quick-action-icon--${action.tone}`}><Icon size={19} strokeWidth={1.8}/></span><span className="quick-action-copy"><strong>{action.title}</strong><small>{action.description}</small></span><ArrowUpRight className="quick-action-arrow" size={17}/></Link>;})}</div></div>
        <div className="dashboard-panel activity-panel"><div className="panel-heading"><div><span className="section-eyebrow">INVENTARIO</span><h2 className="section-title">Movimientos recientes</h2></div><span className="activity-icon"><ClipboardList size={19}/></span></div>{activities.length===0?<div className="empty-activity"><div className="empty-activity-icon"><FileText size={22}/></div><strong>{loading?"Consultando movimientos":"Sin movimientos recientes"}</strong><p>Los ajustes y consumos de producción aparecerán aquí.</p></div>:<div className="dashboard-activity-list">{activities.map(a=><div className="dashboard-activity-item" key={a.id}><div><strong>{a.material}</strong><small>{dateLabel(a.fecha)} · {a.descripcion}</small></div><StatusPill tone={a.cantidad<0?"amber":"green"}>{a.cantidad>0?"+":""}{numberFormat(a.cantidad,3)}</StatusPill></div>)}</div>}</div>
      </section>
      <section className="dashboard-bottom-note"><div className="bottom-note-mark"><ChefHat size={20}/></div><div><strong>Una operación organizada empieza con información confiable.</strong><p>Valida los materiales, precios y recetas importados antes de utilizarlos en producción o cotizaciones reales.</p></div><Link to="/recetas" className="bottom-note-link">Revisar recetas <ArrowRight size={15}/></Link></section>
    </div>
  );
}
