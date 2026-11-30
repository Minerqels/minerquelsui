import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2, RefreshCw } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { errorText, money, numberFormat } from "../../lib/format";
import type { Material, InventoryRow, MaterialType, Unit } from "../../types/domain";
import { DataTable, EmptyState, Field, FormActions, LoadingState, Modal, Notice, Panel, PanelTitle, SearchBox, SelectInput, StatusPill, TextArea, TextInput, WorkspaceHeader } from "../../components/ui/Workspace";

const blankForm = { nombre: "", tipo: "ingrediente" as MaterialType, unidad_base: "g" as Unit, costo_inicial: "0", costo_actual: "0", costo_fuente: "manual" as Material["costo_fuente"], revisar_datos: false, stock_minimo: "0", activo: true, notas: "" };

export default function MaterialsPage() {
  const [rows, setRows] = useState<Material[]>([]);
  const [stock, setStock] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Material | null>(null);
  const [form, setForm] = useState(blankForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError(null);
    try {
      const [materialsResult, inventoryResult] = await Promise.all([
        supabase.from("materiales").select("*").order("nombre"),
        supabase.from("v_inventario").select("material_id,existencia_base"),
      ]);
      if (materialsResult.error) throw materialsResult.error;
      if (inventoryResult.error) throw inventoryResult.error;
      setRows((materialsResult.data ?? []) as Material[]);
      const map: Record<number, number> = {};
      (inventoryResult.data ?? []).forEach((row: { material_id: number; existencia_base: number }) => { map[Number(row.material_id)] = Number(row.existencia_base ?? 0); });
      setStock(map);
    } catch (err) { setError(errorText(err)); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => rows.filter((row) => {
    const text = `${row.nombre} ${row.notas ?? ""}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (typeFilter === "todos" || row.tipo === typeFilter);
  }), [rows, search, typeFilter]);

  function openCreate() { setEditing(null); setForm(blankForm); setError(null); setModalOpen(true); }
  function openEdit(row: Material) {
    setEditing(row);
    setForm({ nombre: row.nombre, tipo: row.tipo, unidad_base: row.unidad_base, costo_inicial: String(row.costo_inicial), costo_actual: String(row.costo_actual), costo_fuente: row.costo_fuente, revisar_datos: row.revisar_datos, stock_minimo: String(row.stock_minimo ?? 0), activo: row.activo, notas: row.notas ?? "" });
    setError(null); setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(null); setSuccess(null);
    const payload = { nombre: form.nombre.trim(), tipo: form.tipo, unidad_base: form.unidad_base, costo_inicial: Number(form.costo_inicial), costo_actual: Number(form.costo_actual), costo_fuente: form.costo_fuente, revisar_datos: form.revisar_datos, stock_minimo: Number(form.stock_minimo), activo: form.activo, notas: form.notas.trim() || null };
    try {
      if (!payload.nombre) throw new Error("El nombre del material es obligatorio.");
      if ([payload.costo_inicial, payload.costo_actual, payload.stock_minimo].some((value) => !Number.isFinite(value) || value < 0)) throw new Error("Los costos y el stock mínimo deben ser números iguales o mayores que cero.");
      const result = editing
        ? await supabase.from("materiales").update(payload).eq("id", editing.id)
        : await supabase.from("materiales").insert(payload);
      if (result.error) throw result.error;
      setModalOpen(false); setSuccess(editing ? "Material actualizado." : "Material registrado."); await load();
    } catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }

  async function remove(row: Material) {
    if (!window.confirm(`¿Eliminar definitivamente “${row.nombre}”? Si está ligado a recetas, compras o movimientos, PostgreSQL puede impedirlo. Puedes desactivarlo en su lugar.`)) return;
    setError(null); setSuccess(null);
    const { error: deleteError } = await supabase.from("materiales").delete().eq("id", row.id);
    if (deleteError) setError(`${errorText(deleteError)}. Recomendación: desactiva el material para conservar el historial.`);
    else { setSuccess("Material eliminado."); await load(); }
  }

  const typeLabel: Record<MaterialType, string> = { ingrediente: "Ingrediente", empaque: "Empaque", consumible: "Consumible" };

  return <div className="workspace-page">
    <WorkspaceHeader eyebrow="OPERACIÓN · ETAPA 4" title="Materias primas" description="Administra ingredientes, empaques y consumibles, junto con sus costos y existencias." action={<button className="button button--primary" onClick={openCreate}><Plus size={16} /> Nuevo material</button>} />
    {error && !modalOpen ? <Notice kind="error">{error}</Notice> : null}
    {success ? <Notice kind="success">{success}</Notice> : null}
    <div className="workspace-kpi-grid">
      <div className="workspace-kpi"><span>Materiales registrados</span><strong>{rows.length}</strong><small>Catálogo completo</small></div>
      <div className="workspace-kpi"><span>Activos</span><strong>{rows.filter((row) => row.activo).length}</strong><small>Disponibles para operar</small></div>
      <div className="workspace-kpi"><span>Por revisar</span><strong>{rows.filter((row) => row.revisar_datos).length}</strong><small>Datos importados o pendientes</small></div>
      <div className="workspace-kpi"><span>Tipos de material</span><strong>{new Set(rows.map((row) => row.tipo)).size}</strong><small>Ingrediente, empaque y consumible</small></div>
    </div>
    <Panel>
      <PanelTitle title="Catálogo de materiales" description="Los costos por unidad base se expresan en MXN por g, ml o pieza." action={<button className="icon-button" onClick={() => void load()} title="Actualizar"><RefreshCw size={16}/></button>} />
      <div className="workspace-toolbar">
        <div className="workspace-toolbar-start"><SearchBox value={search} onChange={setSearch} placeholder="Buscar material…" /></div>
        <div className="workspace-toolbar-end"><select className="workspace-input" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="todos">Todos los tipos</option><option value="ingrediente">Ingredientes</option><option value="empaque">Empaques</option><option value="consumible">Consumibles</option></select></div>
      </div>
      {loading ? <LoadingState /> : filtered.length === 0 ? <EmptyState title="No hay materiales para mostrar" description="Cambia los filtros o registra un nuevo material." /> : <DataTable minWidth={960}>
        <thead><tr><th>Material</th><th>Tipo</th><th>Existencia</th><th>Costo inicial</th><th>Costo actual</th><th>Origen costo</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>{filtered.map((row) => <tr key={row.id}>
          <td><div className="workspace-row-label"><strong>{row.nombre}</strong><span>{row.unidad_base} · ID {row.id}{row.revisar_datos ? " · Revisar datos" : ""}</span></div></td>
          <td>{typeLabel[row.tipo]}</td>
          <td className="numeric">{numberFormat(stock[row.id] ?? 0, 3)} {row.unidad_base}</td>
          <td className="numeric">{money(row.costo_inicial)}</td><td className="numeric">{money(row.costo_actual)}</td>
          <td><StatusPill tone={row.costo_fuente === "compra" ? "blue" : row.costo_fuente === "excel" ? "amber" : "neutral"}>{row.costo_fuente}</StatusPill></td>
          <td><StatusPill tone={row.activo ? "green" : "red"}>{row.activo ? "Activo" : "Inactivo"}</StatusPill></td>
          <td><div className="workspace-table-actions"><button onClick={() => openEdit(row)} title="Editar"><Pencil size={14}/></button><button className="danger" onClick={() => void remove(row)} title="Eliminar"><Trash2 size={14}/></button></div></td>
        </tr>)}</tbody>
      </DataTable>}
      <p className="workspace-page-note">Las existencias se calculan desde compras y movimientos. No se modifican desde el formulario de materiales.</p>
    </Panel>
    {modalOpen ? <Modal title={editing ? "Editar material" : "Nuevo material"} subtitle="Completa los datos del catálogo. Los costos se registran por unidad base." onClose={() => setModalOpen(false)}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <form onSubmit={handleSubmit}>
        <div className="workspace-form-grid">
          <Field label="Nombre"><TextInput autoFocus required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej. Harina de trigo" /></Field>
          <Field label="Tipo"><SelectInput value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as MaterialType })}><option value="ingrediente">Ingrediente</option><option value="empaque">Empaque</option><option value="consumible">Consumible</option></SelectInput></Field>
          <Field label="Unidad base" hint="Todas las recetas y compras utilizan esta unidad."><SelectInput value={form.unidad_base} onChange={(e) => setForm({ ...form, unidad_base: e.target.value as Unit })}><option value="g">Gramos (g)</option><option value="ml">Mililitros (ml)</option><option value="pza">Pieza (pza)</option></SelectInput></Field>
          <Field label="Costo inicial por unidad base"><TextInput type="number" min="0" step="0.000001" required value={form.costo_inicial} onChange={(e) => setForm({ ...form, costo_inicial: e.target.value })} /></Field>
          <Field label="Costo actual por unidad base"><TextInput type="number" min="0" step="0.000001" required value={form.costo_actual} onChange={(e) => setForm({ ...form, costo_actual: e.target.value })} /></Field>
          <Field label="Stock mínimo" hint="Nivel de alerta expresado en g, ml o pza."><TextInput type="number" min="0" step="0.0001" value={form.stock_minimo} onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })} /></Field>
          <Field label="Origen del costo"><SelectInput value={form.costo_fuente} onChange={(e) => setForm({ ...form, costo_fuente: e.target.value as Material["costo_fuente"] })}><option value="manual">Manual</option><option value="excel">Excel / referencia</option><option value="compra">Compra</option></SelectInput></Field>
          <Field label="Notas" className="workspace-field--full"><TextArea value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} placeholder="Presentación, proveedor habitual o información adicional…" /></Field>
          <label className="workspace-check-row"><input type="checkbox" checked={form.revisar_datos} onChange={(e) => setForm({ ...form, revisar_datos: e.target.checked })}/> Marcar para revisión</label>
          <label className="workspace-check-row"><input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })}/> Material activo</label>
        </div>
        <FormActions onCancel={() => setModalOpen(false)} busy={busy} submitLabel={editing ? "Guardar cambios" : "Crear material"}/>
      </form>
    </Modal> : null}
  </div>;
}
