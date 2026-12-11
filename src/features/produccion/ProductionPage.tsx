import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CookingPot, RefreshCw } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { dateLabel, errorText, numberFormat, todayISO } from "../../lib/format";
import type {
  Material,
  Product,
  ProductionRun,
  Recipe,
  RecipeIngredient,
} from "../../types/domain";
import {
  DataTable,
  EmptyState,
  Field,
  FormActions,
  LoadingState,
  Modal,
  Notice,
  Panel,
  PanelTitle,
  SelectInput,
  StatusPill,
  TextArea,
  TextInput,
  WorkspaceHeader,
} from "../../components/ui/Workspace";

type PlannedIngredient = RecipeIngredient & {
  material: Material | undefined;
  required: number;
  available: number;
  ok: boolean;
};

const blank = {
  receta_id: "",
  cantidad: "1",
  fecha: todayISO(),
  notas: "",
};

export default function ProductionPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  // const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [stock, setStock] = useState<Record<number, number>>({});
  const [details, setDetails] = useState<RecipeIngredient[]>([]);
  const [runs, setRuns] = useState<ProductionRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);

    const [recipesResult, productsResult, materialsResult, stockResult, runsResult] =
      await Promise.all([
        supabase.from("recetas").select("*").eq("activa", true).order("nombre"),
        supabase.from("productos").select("*").order("nombre"),
        supabase.from("materiales").select("*").order("nombre"),
        supabase.from("v_inventario").select("material_id,existencia_base"),
        supabase
          .from("producciones")
          .select("*")
          .order("fecha", { ascending: false })
          .order("id", { ascending: false })
          .limit(30),
      ]);

    const firstError =
      recipesResult.error ??
      productsResult.error ??
      materialsResult.error ??
      stockResult.error ??
      runsResult.error;

    if (firstError) {
      setError(errorText(firstError));
      setLoading(false);
      return;
    }

    const recipeRows = (recipesResult.data ?? []) as Recipe[];
    const productRows = (productsResult.data ?? []) as Product[];
    const materialRows = (materialsResult.data ?? []) as Material[];
    const stockMap: Record<number, number> = {};

    (stockResult.data ?? []).forEach((row) => {
      stockMap[Number(row.material_id)] = Number(row.existencia_base ?? 0);
    });

    setRecipes(recipeRows);
    // setProducts(productRows);
    setMaterials(materialRows);
    setStock(stockMap);
    setRuns(
      (runsResult.data ?? []).map((row) => ({
        ...(row as ProductionRun),
        receta: recipeRows.find((recipe) => recipe.id === Number(row.receta_id)),
        producto: productRows.find((product) => product.id === Number(row.producto_id)),
      })),
    );
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  const selected = recipes.find((recipe) => recipe.id === Number(form.receta_id));

  const planned = useMemo<PlannedIngredient[]>(() => {
    if (!selected) return [];

    const quantity = Number(form.cantidad);
    const scale = quantity / Number(selected.rendimiento);

    return details.map((line) => {
      const material = materials.find((item) => item.id === Number(line.material_id));
      const required = Number(line.cantidad_base) * scale;
      const available = stock[line.material_id] ?? 0;

      return {
        ...line,
        material,
        required,
        available,
        ok: Number.isFinite(required) && required > 0 && available + 1e-8 >= required,
      };
    });
  }, [selected, details, materials, stock, form.cantidad]);

  // Importante: los registros de receta_ingredientes no contienen la propiedad
  // `material`. La asociamos aquí contra el catálogo `materiales` antes de validar.
  // La validación anterior usaba details.every(line => line.material && ...),
  // lo que siempre devolvía false aunque el material sí existiera en el catálogo.
  const canCook =
    Boolean(selected) &&
    !selected?.necesita_revision &&
    Number.isFinite(Number(form.cantidad)) &&
    Number(form.cantidad) > 0 &&
    details.length > 0 &&
    planned.length === details.length &&
    planned.every(
      (line) =>
        Boolean(line.material) &&
        Boolean(line.material?.activo) &&
        !line.material?.revisar_datos &&
        line.ok,
    );

  async function chooseRecipe(id: string) {
    setForm((current) => ({ ...current, receta_id: id }));
    setDetails([]);
    setError(null);

    if (!id) return;

    setLoadingRecipe(true);
    const { data, error: queryError } = await supabase
      .from("receta_ingredientes")
      .select("id,material_id,cantidad_base,notas")
      .eq("receta_id", Number(id))
      .order("id");

    if (queryError) {
      setError(errorText(queryError));
      setLoadingRecipe(false);
      return;
    }

    setDetails(
      (data ?? []).map((row) => ({
        id: Number(row.id),
        material_id: Number(row.material_id),
        cantidad_base: Number(row.cantidad_base),
        notas: row.notas ?? null,
        material: materials.find((material) => material.id === Number(row.material_id)),
      })),
    );
    setLoadingRecipe(false);
  }

  function openCook() {
    const firstRecipe = recipes.find((recipe) => recipe.activa);
    setForm({ ...blank, receta_id: firstRecipe ? String(firstRecipe.id) : "" });
    setDetails([]);
    setError(null);
    setSuccess(null);
    setShowForm(true);

    if (firstRecipe) void chooseRecipe(String(firstRecipe.id));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCook || busy) return;

    setBusy(true);
    setError(null);

    try {
      const { data, error: rpcError } = await supabase.rpc("registrar_produccion", {
        p_receta_id: Number(form.receta_id),
        p_cantidad: Number(form.cantidad),
        p_fecha: form.fecha,
        p_notas: form.notas.trim() || null,
      });

      if (rpcError) throw rpcError;

      setShowForm(false);
      setSuccess(
        `Producción registrada correctamente. Folio #${data}. Se descontaron las materias primas en una sola transacción.`,
      );
      await load();
    } catch (saveError) {
      setError(errorText(saveError));
    } finally {
      setBusy(false);
    }
  }

  const hasMissingMaterials = planned.some((line) => !line.material);
  const hasMaterialsUnderReview = planned.some((line) => line.material?.revisar_datos);
  const hasInactiveMaterials = planned.some((line) => line.material && !line.material.activo);
  const hasInsufficientStock = planned.some((line) => line.material && !line.ok);

  return (
    <div className="workspace-page">
      <WorkspaceHeader
        eyebrow="OPERACIÓN · ETAPA 8"
        title="Producción"
        description="Registra la elaboración real de recetas y descuenta los materiales necesarios de manera transaccional."
        action={
          <button
            className="button button--primary"
            onClick={openCook}
            disabled={recipes.length === 0}
          >
            <CookingPot size={16} /> Cocinar producto
          </button>
        }
      />

      {error && !showForm ? <Notice kind="error">{error}</Notice> : null}
      {success ? <Notice kind="success">{success}</Notice> : null}

      <div className="workspace-kpi-grid">
        <div className="workspace-kpi">
          <span>Plantillas activas</span>
          <strong>{recipes.length}</strong>
          <small>Disponibles para producir</small>
        </div>
        <div className="workspace-kpi">
          <span>Corridas registradas</span>
          <strong>{runs.length}</strong>
          <small>Últimos 30 registros</small>
        </div>
        <div className="workspace-kpi">
          <span>Materiales activos</span>
          <strong>{materials.length}</strong>
          <small>Disponibles en el inventario</small>
        </div>
      </div>

      <Panel>
        <PanelTitle
          title="Historial de producción"
          description="Cada corrida registra un folio y los consumos relacionados en movimientos_inventario."
          action={
            <button
              className="icon-button"
              onClick={() => void load()}
              title="Actualizar"
              type="button"
            >
              <RefreshCw size={16} />
            </button>
          }
        />

        {loading ? (
          <LoadingState />
        ) : runs.length === 0 ? (
          <EmptyState
            title="Todavía no hay producción registrada"
            description="Cuando cocines una plantilla, el registro y sus descuentos aparecerán aquí."
          />
        ) : (
          <DataTable minWidth={800}>
            <thead>
              <tr>
                <th>Folio / fecha</th>
                <th>Receta</th>
                <th>Producto</th>
                <th>Cantidad producida</th>
                <th>Notas</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <tr key={run.id}>
                  <td>
                    <div className="workspace-row-label">
                      <strong>Producción #{run.id}</strong>
                      <span>{dateLabel(run.fecha)}</span>
                    </div>
                  </td>
                  <td>{run.receta?.nombre ?? `Receta #${run.receta_id ?? "—"}`}</td>
                  <td>{run.producto?.nombre ?? "Plantilla independiente"}</td>
                  <td className="numeric">
                    {numberFormat(run.cantidad_producida, 3)} {run.unidad_rendimiento}
                  </td>
                  <td>{run.notas ?? "—"}</td>
                  <td><StatusPill tone="green">Registrada</StatusPill></td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Panel>

      {showForm ? (
        <Modal
          title="Cocinar producto"
          subtitle="La cantidad se expresa en la unidad de rendimiento de la plantilla. Las existencias se validan antes de descontar."
          wide
          onClose={() => setShowForm(false)}
        >
          {error ? <Notice kind="error">{error}</Notice> : null}
          <Notice kind="warning">
            El descuento es irreversible como movimiento histórico. Para corregir un error registra un ajuste de inventario justificado. Las plantillas y los materiales marcados para revisión deben validarse antes de producir.
          </Notice>

          <form onSubmit={save}>
            <div className="workspace-form-grid workspace-form-grid--three">
              <Field label="Plantilla de producción">
                <SelectInput
                  required
                  value={form.receta_id}
                  onChange={(event) => void chooseRecipe(event.target.value)}
                >
                  <option value="">Seleccionar receta…</option>
                  {recipes.map((recipe) => (
                    <option key={recipe.id} value={recipe.id}>
                      {recipe.nombre} · rinde {numberFormat(recipe.rendimiento, 3)} {recipe.unidad_rendimiento}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <Field label="Cantidad a producir">
                <TextInput
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  required
                  value={form.cantidad}
                  onChange={(event) => setForm({ ...form, cantidad: event.target.value })}
                />
              </Field>

              <Field label="Fecha">
                <TextInput
                  type="date"
                  value={form.fecha}
                  onChange={(event) => setForm({ ...form, fecha: event.target.value })}
                />
              </Field>

              <Field label="Notas" className="workspace-field--full">
                <TextArea
                  value={form.notas}
                  onChange={(event) => setForm({ ...form, notas: event.target.value })}
                />
              </Field>
            </div>

            <hr className="workspace-divider" />

            <PanelTitle
              title="Consumo previsto"
              description={
                selected
                  ? `Escala de receta: ${numberFormat(Number(form.cantidad) / Number(selected.rendimiento), 4)} × rendimiento base.`
                  : "Selecciona una plantilla para consultar el consumo."
              }
            />

            {!selected ? (
              <EmptyState
                title="Selecciona una receta"
                description="Se mostrará el consumo necesario antes de cocinar."
              />
            ) : loadingRecipe ? (
              <LoadingState label="Cargando ingredientes de la receta…" />
            ) : details.length === 0 ? (
              <EmptyState
                title="Esta receta no tiene ingredientes"
                description="Agrega ingredientes a la plantilla antes de registrar producción."
              />
            ) : (
              <DataTable minWidth={620}>
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Necesario</th>
                    <th>Disponible</th>
                    <th>Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {planned.map((line) => (
                    <tr key={line.material_id}>
                      <td>{line.material?.nombre ?? `Material #${line.material_id}`}</td>
                      <td className="numeric">
                        {numberFormat(line.required, 4)} {line.material?.unidad_base ?? ""}
                      </td>
                      <td className="numeric">
                        {numberFormat(line.available, 4)} {line.material?.unidad_base ?? ""}
                      </td>
                      <td>
                        {!line.material ? (
                          <StatusPill tone="red">Material no disponible</StatusPill>
                        ) : line.material.revisar_datos ? (
                          <StatusPill tone="amber">Revisar datos</StatusPill>
                        ) : !line.material.activo ? (
                          <StatusPill tone="red">Inactivo</StatusPill>
                        ) : line.ok ? (
                          <StatusPill tone="green">Suficiente</StatusPill>
                        ) : (
                          <StatusPill tone="red">Insuficiente</StatusPill>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}

            {selected?.necesita_revision ? (
              <Notice kind="error">
                Esta plantilla está marcada para revisión. Edita la receta y desmarca «Requiere revisión» cuando hayas validado sus cantidades.
              </Notice>
            ) : null}
            {hasMissingMaterials ? (
              <Notice kind="error">
                Al menos un ingrediente apunta a un material que no está disponible en el catálogo activo. Revisa la receta y el catálogo de materiales.
              </Notice>
            ) : null}
            {hasMaterialsUnderReview ? (
              <Notice kind="error">
                Al menos un material está marcado para revisión. Valida sus datos desde Materias primas antes de producir.
              </Notice>
            ) : null}
            {hasInactiveMaterials ? (
              <Notice kind="error">La receta contiene materiales inactivos.</Notice>
            ) : null}
            {hasInsufficientStock ? (
              <Notice kind="error">
                El inventario disponible no cubre todas las cantidades necesarias. Registra una compra o un ajuste antes de producir.
              </Notice>
            ) : null}

            <FormActions
              onCancel={() => setShowForm(false)}
              busy={busy || loadingRecipe}
              disabled={!canCook}
              submitLabel="Confirmar y descontar inventario"
            />
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
