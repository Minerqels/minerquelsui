import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { dateLabel, errorText, money, numberFormat, todayISO } from "../../lib/format";
import type {
  Client,
  Material,
  Product,
  Quote,
  Recipe,
  RecipeCharge,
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
  SearchBox,
  SelectInput,
  StatusPill,
  TextArea,
  TextInput,
  WorkspaceHeader,
} from "../../components/ui/Workspace";

type ChargeCategory = RecipeCharge["categoria"];

type QuoteLine = {
  key: string;
  product_id: number;
  cantidad: number;
};

type ExtraCharge = {
  key: string;
  lineKey: string;
  concepto: string;
  categoria: ChargeCategory;
  cantidad: number;
  costo_unitario: number;
  notas: string;
};

type PreviewLine = {
  lineKey: string;
  product: Product;
  quantity: number;
  unitCost: number;
  totalCost: number;
  suggestedPrice: number;
  recipeName: string | null;
  extraCost: number;
};

type QuotePartRow = {
  id: number;
  producto_id: number | null;
  descripcion: string;
  cantidad: number;
  precio_venta_unitario: number;
};

type QuoteChargeRow = {
  id: number;
  partida_id: number | null;
  concepto: string;
  categoria: ChargeCategory;
  cantidad: number;
  costo_unitario: number;
  notas: string | null;
  origen: "receta" | "manual";
};

const statusLabels: Record<Quote["estado"], string> = {
  borrador: "Borrador",
  enviada: "Enviada",
  rechazada: "Rechazada",
  vencida: "Vencida",
  convertida: "Convertida",
};

const chargeCategories: { value: ChargeCategory; label: string }[] = [
  { value: "mano_obra", label: "Mano de obra" },
  { value: "luz", label: "Luz" },
  { value: "agua", label: "Agua" },
  { value: "gas", label: "Gas" },
  { value: "empaque", label: "Empaque" },
  { value: "transporte", label: "Transporte" },
  { value: "decoracion", label: "Decoración" },
  { value: "otro", label: "Otro" },
];

let localKeySequence = 0;
function newLocalKey(prefix: string): string {
  localKeySequence += 1;
  return `${prefix}-${Date.now()}-${localKeySequence}`;
}

function makeLine(productId = 0, quantity = 1): QuoteLine {
  return { key: newLocalKey("line"), product_id: productId, cantidad: quantity };
}

function makeExtraCharge(lineKey: string): ExtraCharge {
  return {
    key: newLocalKey("charge"),
    lineKey,
    concepto: "",
    categoria: "mano_obra",
    cantidad: 1,
    costo_unitario: 0,
    notas: "",
  };
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [recipeCharges, setRecipeCharges] = useState<RecipeCharge[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<number | null>(null);
  const [clientId, setClientId] = useState("");
  const [fecha, setFecha] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [multiplier, setMultiplier] = useState("2.5");
  const [lines, setLines] = useState<QuoteLine[]>([makeLine()]);
  const [extraCharges, setExtraCharges] = useState<ExtraCharge[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<number | null>(null);
  const [detailLines, setDetailLines] = useState<QuotePartRow[]>([]);
  const [detailIngredients, setDetailIngredients] = useState<Record<string, unknown>[]>([]);
  const [detailCharges, setDetailCharges] = useState<QuoteChargeRow[]>([]);

  async function load() {
    setLoading(true);
    setError(null);

    const [headersResult, summariesResult, clientsResult, productsResult, recipesResult, materialsResult] =
      await Promise.all([
        supabase
          .from("cotizaciones")
          .select("id,cliente_id,estado,fecha,notas,multiplicador")
          .order("fecha", { ascending: false })
          .order("id", { ascending: false }),
        supabase.from("v_cotizacion_resumen").select("*"),
        supabase.from("clientes").select("*").order("nombre"),
        // Cargamos productos y recetas inactivos también para poder identificar
        // referencias históricas y explicar por qué no se pueden volver a cotizar.
        supabase.from("productos").select("*").order("nombre"),
        supabase.from("recetas").select("*").order("nombre"),
        supabase.from("materiales").select("*").order("nombre"),
      ]);

    const firstError =
      headersResult.error ??
      summariesResult.error ??
      clientsResult.error ??
      productsResult.error ??
      recipesResult.error ??
      materialsResult.error;

    if (firstError) {
      setError(errorText(firstError));
      setLoading(false);
      return;
    }

    const recipeRows = (recipesResult.data ?? []) as Recipe[];
    const recipeIds = recipeRows.map((recipe) => Number(recipe.id));
    let ingredientRows: RecipeIngredient[] = [];
    let chargeRows: RecipeCharge[] = [];

    if (recipeIds.length > 0) {
      const [ingredientsResult, chargesResult] = await Promise.all([
        supabase.from("receta_ingredientes").select("*").in("receta_id", recipeIds),
        supabase.from("receta_cargos").select("*").in("receta_id", recipeIds),
      ]);

      if (ingredientsResult.error || chargesResult.error) {
        setError(errorText(ingredientsResult.error ?? chargesResult.error));
        setLoading(false);
        return;
      }

      ingredientRows = (ingredientsResult.data ?? []).map((row) => ({
        ...(row as RecipeIngredient),
        receta_id: Number(row.receta_id),
        material_id: Number(row.material_id),
        cantidad_base: Number(row.cantidad_base),
      }));
      chargeRows = (chargesResult.data ?? []).map((row) => ({
        ...(row as RecipeCharge),
        receta_id: Number(row.receta_id),
        cantidad: Number(row.cantidad),
        costo_unitario: Number(row.costo_unitario),
      }));
    }

    const headers = (headersResult.data ?? []) as {
      id: number;
      multiplicador: number;
    }[];
    const summaries = (summariesResult.data ?? []) as Quote[];

    setQuotes(
      summaries.map((row) => ({
        ...row,
        multiplicador: Number(
          headers.find((header) => Number(header.id) === Number(row.cotizacion_id))
            ?.multiplicador ?? 2.5,
        ),
      })),
    );
    setClients((clientsResult.data ?? []) as Client[]);
    setProducts((productsResult.data ?? []) as Product[]);
    setRecipes(recipeRows);
    setMaterials((materialsResult.data ?? []) as Material[]);
    setIngredients(ingredientRows);
    setRecipeCharges(chargeRows);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(
    () =>
      quotes.filter((quote) =>
        `${quote.cotizacion_id} ${clients.find((client) => client.id === quote.cliente_id)?.nombre ?? ""} ${quote.estado}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [quotes, clients, query],
  );

  const activeProducts = useMemo(
    () => products.filter((product) => product.activo),
    [products],
  );

  const preview = useMemo<PreviewLine[]>(() => {
    const factor = Number(multiplier);

    return lines
      .filter((line) => line.product_id > 0 && line.cantidad > 0)
      .flatMap((line) => {
        const product = products.find((item) => item.id === line.product_id);
        if (!product) return [];

        const recipe = recipes.find((item) => item.producto_id === product.id && item.activa);
        const scale = recipe ? line.cantidad / Number(recipe.rendimiento) : 0;
        const ingredientCost = recipe
          ? ingredients
              .filter((item) => item.receta_id === recipe.id)
              .reduce((sum, item) => {
                const material = materials.find((candidate) => candidate.id === item.material_id);
                return sum + Number(item.cantidad_base) * scale * Number(material?.costo_actual ?? 0);
              }, 0)
          : 0;
        const recipeChargeCost = recipe
          ? recipeCharges
              .filter((charge) => charge.receta_id === recipe.id)
              .reduce(
                (sum, charge) =>
                  sum + Number(charge.cantidad) * scale * Number(charge.costo_unitario),
                0,
              )
          : 0;
        const extraCost = extraCharges
          .filter((charge) => charge.lineKey === line.key)
          .reduce((sum, charge) => sum + Number(charge.cantidad) * Number(charge.costo_unitario), 0);

        const totalCost = ingredientCost + recipeChargeCost + extraCost;
        const unitCost = totalCost / line.cantidad;
        const suggestedPrice = recipe
          ? totalCost > 0
            ? roundMoney(unitCost * factor)
            : Number(product.precio_lista)
          : Number(product.precio_lista) +
            (extraCost > 0 ? roundMoney((extraCost / line.cantidad) * factor) : 0);

        return [
          {
            lineKey: line.key,
            product,
            quantity: line.cantidad,
            unitCost,
            totalCost,
            suggestedPrice,
            recipeName: recipe?.nombre ?? null,
            extraCost,
          },
        ];
      });
  }, [lines, products, recipes, ingredients, materials, recipeCharges, extraCharges, multiplier]);

  const materialTotals = useMemo(() => {
    const map = new Map<number, { material: Material; quantity: number; cost: number }>();

    for (const line of lines) {
      const product = products.find((item) => item.id === line.product_id);
      const recipe = recipes.find((item) => item.producto_id === product?.id && item.activa);
      if (!recipe || line.cantidad <= 0) continue;

      const scale = line.cantidad / Number(recipe.rendimiento);
      for (const ingredient of ingredients.filter((item) => item.receta_id === recipe.id)) {
        const material = materials.find((item) => item.id === ingredient.material_id);
        if (!material) continue;

        const current = map.get(material.id) ?? { material, quantity: 0, cost: 0 };
        const quantity = Number(ingredient.cantidad_base) * scale;
        current.quantity += quantity;
        current.cost += quantity * Number(material.costo_actual);
        map.set(material.id, current);
      }
    }

    return [...map.values()].sort((a, b) => a.material.nombre.localeCompare(b.material.nombre));
  }, [lines, products, recipes, ingredients, materials]);

  const totalCost = preview.reduce((sum, line) => sum + line.totalCost, 0);
  const totalSale = preview.reduce((sum, line) => sum + line.suggestedPrice * line.quantity, 0);
  const multiplierValue = Number(multiplier);

  function startCreate() {
    setEditingQuoteId(null);
    setClientId("");
    setFecha(todayISO());
    setNotes("");
    setMultiplier("2.5");
    setLines([makeLine(activeProducts[0]?.id ?? 0)]);
    setExtraCharges([]);
    setError(null);
    setSuccess(null);
    setDetailsId(null);
    setOpen(true);
  }

  function addLine() {
    const unused = activeProducts.find((product) => !lines.some((line) => line.product_id === product.id));
    setLines((current) => [...current, makeLine(unused?.id ?? activeProducts[0]?.id ?? 0)]);
  }

  function removeLine(lineKey: string) {
    setLines((current) => current.filter((line) => line.key !== lineKey));
    setExtraCharges((current) => current.filter((charge) => charge.lineKey !== lineKey));
  }

  function updateLine(lineKey: string, patch: Partial<QuoteLine>) {
    setLines((current) =>
      current.map((line) => (line.key === lineKey ? { ...line, ...patch } : line)),
    );
  }

  function updateExtraCharge(chargeKey: string, patch: Partial<ExtraCharge>) {
    setExtraCharges((current) =>
      current.map((charge) => (charge.key === chargeKey ? { ...charge, ...patch } : charge)),
    );
  }

  async function startEdit(quote: Quote) {
    if (!(["borrador", "enviada"] as Quote["estado"][]).includes(quote.estado)) return;

    setLoadingEdit(true);
    setError(null);
    setSuccess(null);

    try {
      const [headerResult, partsResult, chargesResult] = await Promise.all([
        supabase.from("cotizaciones").select("*").eq("id", quote.cotizacion_id).single(),
        supabase
          .from("cotizacion_partidas")
          .select("*")
          .eq("cotizacion_id", quote.cotizacion_id)
          .order("id"),
        supabase
          .from("cotizacion_cargos")
          .select("*")
          .eq("cotizacion_id", quote.cotizacion_id)
          .eq("origen", "manual")
          .order("id"),
      ]);

      const firstError = headerResult.error ?? partsResult.error ?? chargesResult.error;
      if (firstError) throw firstError;

      const header = headerResult.data as {
        cliente_id: number | null;
        fecha: string;
        notas: string | null;
        multiplicador: number;
        estado: Quote["estado"];
      };

      if (!["borrador", "enviada"].includes(header.estado)) {
        throw new Error("Solo se pueden editar cotizaciones en borrador o enviadas.");
      }

      const partRows = (partsResult.data ?? []) as QuotePartRow[];
      if (partRows.length === 0) throw new Error("La cotización no contiene partidas para editar.");

      const keyByPartId = new Map<number, string>();
      const nextLines = partRows.map((part) => {
        const productId = Number(part.producto_id ?? 0);
        const product = products.find((item) => item.id === productId);
        if (!productId || !product) {
          throw new Error(
            `No se puede editar la partida «${part.descripcion}» porque el producto asociado ya no existe en el catálogo.`,
          );
        }
        const line = makeLine(productId, Number(part.cantidad));
        keyByPartId.set(Number(part.id), line.key);
        return line;
      });

      const manualChargeRows = (chargesResult.data ?? []) as QuoteChargeRow[];
      const nextExtraCharges = manualChargeRows.map((charge) => {
        const lineKey = charge.partida_id ? keyByPartId.get(Number(charge.partida_id)) : undefined;
        if (!lineKey) {
          throw new Error(
            `El cargo «${charge.concepto}» no está asociado a un producto. Revisa su detalle antes de editar esta cotización.`,
          );
        }
        return {
          key: newLocalKey("charge"),
          lineKey,
          concepto: charge.concepto,
          categoria: charge.categoria,
          cantidad: Number(charge.cantidad),
          costo_unitario: Number(charge.costo_unitario),
          notas: charge.notas ?? "",
        } satisfies ExtraCharge;
      });

      setEditingQuoteId(quote.cotizacion_id);
      setClientId(header.cliente_id ? String(header.cliente_id) : "");
      setFecha(header.fecha);
      setNotes(header.notas ?? "");
      setMultiplier(String(header.multiplicador ?? 2.5));
      setLines(nextLines);
      setExtraCharges(nextExtraCharges);
      setDetailsId(null);
      setOpen(true);
    } catch (editError) {
      setError(errorText(editError));
    } finally {
      setLoadingEdit(false);
    }
  }

  async function saveQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      const cleanLines = lines.filter((line) => line.product_id > 0 && line.cantidad > 0);
      if (cleanLines.length === 0) {
        throw new Error("Agrega al menos un producto y una cantidad válida.");
      }
      if (!Number.isFinite(multiplierValue) || multiplierValue <= 0) {
        throw new Error("El multiplicador debe ser mayor que cero.");
      }

      for (const line of cleanLines) {
        const product = products.find((item) => item.id === line.product_id);
        if (!product || !product.activo) {
          throw new Error("Selecciona un producto activo del catálogo.");
        }

        const linkedRecipe = recipes.find((item) => item.producto_id === product.id);
        if (linkedRecipe && !linkedRecipe.activa) {
          throw new Error(`La plantilla «${linkedRecipe.nombre}» está inactiva. Actívala antes de cotizar.`);
        }

        const recipe = recipes.find((item) => item.producto_id === product.id && item.activa);
        if (!recipe) continue;

        if (recipe.necesita_revision) {
          throw new Error(`La plantilla «${recipe.nombre}» está marcada para revisión. Valídala antes de cotizar.`);
        }

        const recipeIngredients = ingredients.filter((item) => item.receta_id === recipe.id);
        if (recipeIngredients.length === 0) {
          throw new Error(`La plantilla «${recipe.nombre}» no contiene ingredientes.`);
        }

        for (const ingredient of recipeIngredients) {
          const material = materials.find((item) => item.id === ingredient.material_id);
          if (!material || !material.activo) {
            throw new Error(`La receta «${recipe.nombre}» utiliza un material inactivo o inexistente.`);
          }
          if (material.revisar_datos) {
            throw new Error(`El material «${material.nombre}» está marcado para revisión.`);
          }
        }
      }

      const partIndexByKey = new Map(
        cleanLines.map((line, index) => [line.key, index + 1] as const),
      );

      const cleanCharges = extraCharges.map((charge) => {
        const partIndex = partIndexByKey.get(charge.lineKey);
        if (!partIndex) {
          throw new Error("Asocia cada cargo adicional con una de las partidas de producto.");
        }
        if (!charge.concepto.trim()) throw new Error("Escribe el concepto de cada cargo adicional.");
        if (
          !Number.isFinite(charge.cantidad) ||
          charge.cantidad < 0 ||
          !Number.isFinite(charge.costo_unitario) ||
          charge.costo_unitario < 0
        ) {
          throw new Error(`Revisa las cantidades y el costo del cargo «${charge.concepto}».`);
        }
        return {
          partida_indice: partIndex,
          concepto: charge.concepto.trim(),
          categoria: charge.categoria,
          cantidad: Number(charge.cantidad),
          costo_unitario: Number(charge.costo_unitario),
          notas: charge.notas.trim() || null,
        };
      });

      const { data, error: rpcError } = await supabase.rpc("guardar_cotizacion_completa", {
        p_cotizacion_id: editingQuoteId,
        p_cliente_id: clientId ? Number(clientId) : null,
        p_fecha: fecha,
        p_notas: notes.trim() || null,
        p_multiplicador: multiplierValue,
        p_items: cleanLines.map((line) => ({
          product_id: line.product_id,
          cantidad: line.cantidad,
        })),
        p_cargos: cleanCharges,
      });

      if (rpcError) throw rpcError;

      const savedQuoteId = Number(data);
      setOpen(false);
      setSuccess(
        editingQuoteId
          ? `Cotización #${savedQuoteId} actualizada. Se recalcularon sus costos con los precios actuales y se guardaron nuevos snapshots. El estado quedó en borrador.`
          : `Cotización #${savedQuoteId} creada. Los costos y cargos quedaron guardados como snapshots.`,
      );
      setEditingQuoteId(null);
      await load();
      setDetailsId(savedQuoteId);
      await loadDetails(savedQuoteId);
    } catch (saveError) {
      setError(errorText(saveError));
    } finally {
      setBusy(false);
    }
  }

  async function loadDetails(id: number) {
    setDetailsId(id);
    const [partsResult, ingredientsResult, chargesResult] = await Promise.all([
      supabase.from("cotizacion_partidas").select("*").eq("cotizacion_id", id).order("id"),
      supabase.from("v_cotizacion_desglose").select("*").eq("cotizacion_id", id).order("ingrediente"),
      supabase.from("cotizacion_cargos").select("*").eq("cotizacion_id", id).order("id"),
    ]);

    const firstError = partsResult.error ?? ingredientsResult.error ?? chargesResult.error;
    if (firstError) {
      setError(errorText(firstError));
      return;
    }

    setDetailLines((partsResult.data ?? []) as QuotePartRow[]);
    setDetailIngredients((ingredientsResult.data ?? []) as Record<string, unknown>[]);
    setDetailCharges((chargesResult.data ?? []) as QuoteChargeRow[]);
  }

  async function updateStatus(quote: Quote, status: Quote["estado"]) {
    if (quote.estado === "convertida") return;
    const { error: updateError } = await supabase
      .from("cotizaciones")
      .update({ estado: status })
      .eq("id", quote.cotizacion_id);

    if (updateError) {
      setError(errorText(updateError));
    } else {
      setSuccess(`Cotización #${quote.cotizacion_id}: ${statusLabels[status].toLowerCase()}.`);
      await load();
    }
  }

  async function refreshCosts(quote: Quote) {
    const { data, error: rpcError } = await supabase.rpc("actualizar_costos_cotizacion", {
      p_cotizacion_id: quote.cotizacion_id,
    });

    if (rpcError) {
      setError(errorText(rpcError));
    } else {
      setSuccess(
        `Se actualizaron ${data} snapshots de materiales en la cotización #${quote.cotizacion_id}. El precio de venta no se modifica automáticamente; edita la cotización para recalcularlo.`,
      );
      await load();
      if (detailsId === quote.cotizacion_id) await loadDetails(quote.cotizacion_id);
    }
  }

  async function remove(quote: Quote) {
    if (quote.estado === "convertida") return;
    if (
      !window.confirm(
        `¿Eliminar la cotización #${quote.cotizacion_id}? Se eliminarán sus partidas, ingredientes snapshot y cargos. Esta operación no puede deshacerse.`,
      )
    ) {
      return;
    }

    const { error: rpcError } = await supabase.rpc("eliminar_cotizacion_segura", {
      p_cotizacion_id: quote.cotizacion_id,
    });

    if (rpcError) {
      setError(errorText(rpcError));
    } else {
      setSuccess(`Cotización #${quote.cotizacion_id} eliminada.`);
      if (detailsId === quote.cotizacion_id) setDetailsId(null);
      await load();
    }
  }

  const statusTone = (status: Quote["estado"]) =>
    status === "convertida"
      ? "blue"
      : status === "enviada"
        ? "green"
        : status === "rechazada"
          ? "red"
          : status === "vencida"
            ? "amber"
            : "neutral";

  return (
    <div className="workspace-page">
      <WorkspaceHeader
        eyebrow="VENTAS · ETAPA 9"
        title="Cotizaciones"
        description="Calcula costos, agrega cargos extraordinarios, modifica cotizaciones abiertas y consulta el consumo consolidado de materias primas."
        action={
          <button
            className="button button--primary"
            onClick={startCreate}
            disabled={activeProducts.length === 0}
          >
            <Plus size={16} /> Nueva cotización
          </button>
        }
      />

      {error && !open ? <Notice kind="error">{error}</Notice> : null}
      {success ? <Notice kind="success">{success}</Notice> : null}

      <div className="workspace-kpi-grid">
        <div className="workspace-kpi">
          <span>Cotizaciones</span>
          <strong>{quotes.length}</strong>
          <small>Historial completo</small>
        </div>
        <div className="workspace-kpi">
          <span>Abiertas</span>
          <strong>{quotes.filter((quote) => ["borrador", "enviada"].includes(quote.estado)).length}</strong>
          <small>Disponibles para editar o convertir</small>
        </div>
        <div className="workspace-kpi">
          <span>Venta cotizada</span>
          <strong>{money(quotes.reduce((sum, quote) => sum + Number(quote.precio_venta), 0))}</strong>
          <small>Importe de cotizaciones guardadas</small>
        </div>
        <div className="workspace-kpi">
          <span>Ganancia estimada</span>
          <strong>{money(quotes.reduce((sum, quote) => sum + Number(quote.ganancia_estimada), 0))}</strong>
          <small>Antes de confirmar pedidos</small>
        </div>
      </div>

      <Panel>
        <PanelTitle
          title="Historial de cotizaciones"
          description="Las cotizaciones convertidas en pedidos se conservan como evidencia y no se pueden editar ni eliminar."
        />
        <div className="workspace-toolbar">
          <SearchBox value={query} onChange={setQuery} placeholder="Buscar cotización o cliente…" />
        </div>

        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Todavía no hay cotizaciones"
            description="Crea una cotización para consultar costos, cantidades y precio sugerido."
          />
        ) : (
          <DataTable minWidth={1120}>
            <thead>
              <tr>
                <th>Folio / fecha</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th>Multiplicador</th>
                <th>Costo</th>
                <th>Precio venta</th>
                <th>Ganancia</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((quote) => {
                const editable = ["borrador", "enviada"].includes(quote.estado);
                return (
                  <tr key={quote.cotizacion_id}>
                    <td>
                      <button
                        className="workspace-inline-link"
                        onClick={() => void loadDetails(quote.cotizacion_id)}
                        type="button"
                      >
                        #{quote.cotizacion_id} · {dateLabel(quote.fecha)}
                      </button>
                    </td>
                    <td>{clients.find((client) => client.id === quote.cliente_id)?.nombre ?? "Sin asignar"}</td>
                    <td><StatusPill tone={statusTone(quote.estado)}>{statusLabels[quote.estado]}</StatusPill></td>
                    <td className="numeric">{numberFormat(Number(quote.multiplicador ?? 2.5), 2)}×</td>
                    <td className="numeric">{money(quote.costo_estimado)}</td>
                    <td className="numeric">{money(quote.precio_venta)}</td>
                    <td className="numeric">{money(quote.ganancia_estimada)}</td>
                    <td>
                      <div className="workspace-table-actions">
                        <button onClick={() => void loadDetails(quote.cotizacion_id)} type="button">
                          Detalle
                        </button>
                        {editable ? (
                          <button
                            onClick={() => void startEdit(quote)}
                            title="Editar cotización"
                            type="button"
                            disabled={loadingEdit}
                          >
                            <Pencil size={13} /> Editar
                          </button>
                        ) : null}
                        {editable ? (
                          <button
                            onClick={() => void refreshCosts(quote)}
                            title="Actualizar precios snapshot de materiales"
                            type="button"
                          >
                            <RefreshCw size={13} />
                          </button>
                        ) : null}
                        {quote.estado === "borrador" ? (
                          <button onClick={() => void updateStatus(quote, "enviada")} type="button">
                            Marcar enviada
                          </button>
                        ) : null}
                        {quote.estado !== "convertida" ? (
                          <button
                            className="danger"
                            onClick={() => void remove(quote)}
                            type="button"
                            title="Eliminar cotización"
                          >
                            <Trash2 size={13} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        )}
      </Panel>

      {detailsId !== null ? (
        <Panel>
          <PanelTitle
            title={`Detalle de cotización #${detailsId}`}
            description="Detalle histórico de productos, materias primas y cargos, con su origen."
            action={
              <button className="icon-button" onClick={() => setDetailsId(null)} type="button">
                ×
              </button>
            }
          />

          <h3 className="section-title">Productos cotizados</h3>
          <DataTable minWidth={650}>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Precio unitario</th>
                <th>Importe venta</th>
              </tr>
            </thead>
            <tbody>
              {detailLines.map((line) => (
                <tr key={line.id}>
                  <td>{line.descripcion}</td>
                  <td className="numeric">{numberFormat(Number(line.cantidad), 3)}</td>
                  <td className="numeric">{money(line.precio_venta_unitario)}</td>
                  <td className="numeric">
                    {money(Number(line.cantidad) * Number(line.precio_venta_unitario))}
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>

          <hr className="workspace-divider" />
          <h3 className="section-title">Materias primas consolidadas</h3>
          <DataTable minWidth={650}>
            <thead>
              <tr>
                <th>Material</th>
                <th>Cantidad total</th>
                <th>Unidad</th>
                <th>Costo snapshot</th>
              </tr>
            </thead>
            <tbody>
              {detailIngredients.map((line, index) => (
                <tr key={String(line.linea_id ?? index)}>
                  <td>{String(line.ingrediente ?? "—")}</td>
                  <td className="numeric">{numberFormat(Number(line.cantidad_base), 4)}</td>
                  <td>{String(line.unidad ?? "—")}</td>
                  <td className="numeric">{money(Number(line.costo_ingrediente ?? 0))}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>

          <hr className="workspace-divider" />
          <h3 className="section-title">Cargos adicionales</h3>
          {detailCharges.length === 0 ? (
            <p className="workspace-page-note">Esta cotización no contiene cargos adicionales.</p>
          ) : (
            <DataTable minWidth={720}>
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>Origen</th>
                  <th>Cantidad</th>
                  <th>Costo unitario</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {detailCharges.map((charge) => (
                  <tr key={charge.id}>
                    <td>{charge.concepto}</td>
                    <td>
                      <StatusPill tone={charge.origen === "manual" ? "blue" : "neutral"}>
                        {charge.origen === "manual" ? "Agregado en cotización" : "Plantilla"}
                      </StatusPill>
                    </td>
                    <td className="numeric">{numberFormat(Number(charge.cantidad), 3)}</td>
                    <td className="numeric">{money(charge.costo_unitario)}</td>
                    <td className="numeric">
                      {money(Number(charge.cantidad) * Number(charge.costo_unitario))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </Panel>
      ) : null}

      {open ? (
        <Modal
          title={editingQuoteId ? `Editar cotización #${editingQuoteId}` : "Crear cotización"}
          subtitle="Agrega productos, define el multiplicador y añade costos extraordinarios. El precio sugerido se calcula con el costo completo."
          wide
          onClose={() => {
            if (!busy) setOpen(false);
          }}
        >
          {error ? <Notice kind="error">{error}</Notice> : null}
          {editingQuoteId ? (
            <Notice kind="warning">
              Al guardar una edición se reconstruyen las partidas usando las recetas y costos actuales. Se genera un nuevo snapshot para esta cotización; el historial de compras y producción no se modifica. Si estaba marcada como enviada, volverá a borrador para que puedas revisar y enviar la versión actualizada.
            </Notice>
          ) : null}

          <form onSubmit={saveQuote}>
            <div className="workspace-form-grid workspace-form-grid--three">
              <Field label="Cliente">
                <SelectInput value={clientId} onChange={(event) => setClientId(event.target.value)}>
                  <option value="">Sin asignar</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.nombre}</option>
                  ))}
                </SelectInput>
              </Field>

              <Field label="Fecha">
                <TextInput type="date" value={fecha} onChange={(event) => setFecha(event.target.value)} />
              </Field>

              <Field label="Multiplicador de precio" hint="Ej. 2.5 equivale a costo unitario × 2.5.">
                <TextInput
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={multiplier}
                  onChange={(event) => setMultiplier(event.target.value)}
                />
              </Field>

              <Field label="Notas" className="workspace-field--full">
                <TextArea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Detalles para esta cotización…"
                />
              </Field>
            </div>

            <hr className="workspace-divider" />
            <PanelTitle
              title="Productos"
              description="Puedes cotizar varios productos y cantidades dentro de un mismo folio."
              action={
                <button type="button" className="button button--secondary" onClick={addLine}>
                  <Plus size={14} /> Agregar producto
                </button>
              }
            />

            <div className="workspace-line-list">
              {lines.map((line) => {
                const linePreview = preview.find((item) => item.lineKey === line.key);
                const selectedProduct = products.find((product) => product.id === line.product_id);
                return (
                  <div className="workspace-line-item" key={line.key}>
                    <Field label="Producto">
                      <SelectInput
                        value={String(line.product_id || "")}
                        onChange={(event) => updateLine(line.key, { product_id: Number(event.target.value) })}
                      >
                        <option value="">Seleccionar…</option>
                        {selectedProduct && !selectedProduct.activo ? (
                          <option value={selectedProduct.id} disabled>
                            {selectedProduct.nombre} · Inactivo (selecciona otro)
                          </option>
                        ) : null}
                        {activeProducts.map((product) => (
                          <option key={product.id} value={product.id}>{product.nombre}</option>
                        ))}
                      </SelectInput>
                    </Field>

                    <Field label="Cantidad">
                      <TextInput
                        type="number"
                        min="0.0001"
                        step="0.0001"
                        value={line.cantidad}
                        onChange={(event) => updateLine(line.key, { cantidad: Number(event.target.value) })}
                      />
                    </Field>

                    <div className="workspace-row-label">
                      <strong>Precio sugerido / unidad</strong>
                      <span>{money(linePreview?.suggestedPrice ?? 0)}</span>
                      <small>{linePreview?.recipeName ?? "Sin receta asociada"}</small>
                    </div>

                    <button
                      type="button"
                      className="icon-button line-remove"
                      onClick={() => removeLine(line.key)}
                      title="Retirar producto"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>

            <hr className="workspace-divider" />
            <PanelTitle
              title="Cargos adicionales de esta cotización"
              description="Agrega mano de obra, decoración especial, envío u otros cargos que no estén incluidos en la plantilla. Cada cargo se asocia a una partida y se integra al costo y al precio sugerido."
              action={
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => {
                    const firstLine = lines.find((line) => line.product_id > 0);
                    if (firstLine) setExtraCharges((current) => [...current, makeExtraCharge(firstLine.key)]);
                  }}
                  disabled={!lines.some((line) => line.product_id > 0)}
                >
                  <Plus size={14} /> Agregar cargo
                </button>
              }
            />

            {extraCharges.length === 0 ? (
              <EmptyState
                title="Sin cargos extraordinarios"
                description="Los cargos configurados en la receta ya se incluyen automáticamente. Aquí puedes añadir cargos específicos para esta cotización."
              />
            ) : (
              <div className="workspace-line-list">
                {extraCharges.map((charge) => (
                  <div className="workspace-line-item" key={charge.key}>
                    <Field label="Concepto">
                      <TextInput
                        value={charge.concepto}
                        onChange={(event) => updateExtraCharge(charge.key, { concepto: event.target.value })}
                        placeholder="Ej. Mano de obra adicional"
                      />
                    </Field>

                    <Field label="Categoría">
                      <SelectInput
                        value={charge.categoria}
                        onChange={(event) => updateExtraCharge(charge.key, { categoria: event.target.value as ChargeCategory })}
                      >
                        {chargeCategories.map((category) => (
                          <option key={category.value} value={category.value}>{category.label}</option>
                        ))}
                      </SelectInput>
                    </Field>

                    <Field label="Aplicar a producto">
                      <SelectInput
                        value={charge.lineKey}
                        onChange={(event) => updateExtraCharge(charge.key, { lineKey: event.target.value })}
                      >
                        {lines.filter((line) => line.product_id > 0).map((line) => (
                          <option key={line.key} value={line.key}>
                            {products.find((product) => product.id === line.product_id)?.nombre ?? "Producto"}
                          </option>
                        ))}
                      </SelectInput>
                    </Field>

                    <Field label="Cantidad">
                      <TextInput
                        type="number"
                        min="0"
                        step="0.0001"
                        value={charge.cantidad}
                        onChange={(event) => updateExtraCharge(charge.key, { cantidad: Number(event.target.value) })}
                      />
                    </Field>

                    <Field label="Costo unitario (MXN)">
                      <TextInput
                        type="number"
                        min="0"
                        step="0.01"
                        value={charge.costo_unitario}
                        onChange={(event) => updateExtraCharge(charge.key, { costo_unitario: Number(event.target.value) })}
                      />
                    </Field>

                    <button
                      type="button"
                      className="icon-button line-remove"
                      onClick={() => setExtraCharges((current) => current.filter((item) => item.key !== charge.key))}
                      title="Retirar cargo"
                    >
                      <Trash2 size={15} />
                    </button>
                    <Field label="Notas del cargo" className="workspace-field--full">
                      <TextInput
                        value={charge.notas}
                        onChange={(event) => updateExtraCharge(charge.key, { notas: event.target.value })}
                        placeholder="Opcional"
                      />
                    </Field>
                    <div className="workspace-row-label">
                      <strong>Total del cargo</strong>
                      <span>{money(charge.cantidad * charge.costo_unitario)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="workspace-kpi-grid" style={{ marginTop: 18 }}>
              <div className="workspace-kpi">
                <span>Costo estimado</span>
                <strong>{money(totalCost)}</strong>
                <small>Ingredientes + cargos de receta + extras</small>
              </div>
              <div className="workspace-kpi">
                <span>Precio de venta</span>
                <strong>{money(totalSale)}</strong>
                <small>Con multiplicador</small>
              </div>
              <div className="workspace-kpi">
                <span>Ganancia estimada</span>
                <strong>{money(totalSale - totalCost)}</strong>
                <small>Antes de confirmar</small>
              </div>
              <div className="workspace-kpi">
                <span>Materiales distintos</span>
                <strong>{materialTotals.length}</strong>
                <small>Consolidados entre productos</small>
              </div>
            </div>

            <PanelTitle
              title="Consumo consolidado de materias primas"
              description="Cantidades necesarias para el conjunto de productos agregados."
            />
            {materialTotals.length === 0 ? (
              <Notice kind="warning">
                No se encontraron ingredientes asociados a los productos seleccionados. Los productos sin receta conservan su precio de lista como referencia y no calculan consumo.
              </Notice>
            ) : (
              <DataTable minWidth={620}>
                <thead>
                  <tr>
                    <th>Materia prima</th>
                    <th>Cantidad total</th>
                    <th>Unidad</th>
                    <th>Costo</th>
                  </tr>
                </thead>
                <tbody>
                  {materialTotals.map((item) => (
                    <tr key={item.material.id}>
                      <td>{item.material.nombre}</td>
                      <td className="numeric">{numberFormat(item.quantity, 4)}</td>
                      <td>{item.material.unidad_base}</td>
                      <td className="numeric">{money(item.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}

            <p className="workspace-page-note">
              Los cargos que pertenecen a las recetas se incluyen automáticamente. Los cargos extraordinarios se guardan separados con origen «manual». Los costos se guardan como snapshot; editar una cotización vuelve a calcular sus snapshots con los costos vigentes.
            </p>

            <FormActions
              onCancel={() => setOpen(false)}
              busy={busy}
              submitLabel={editingQuoteId ? "Guardar cambios" : "Guardar cotización"}
            />
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
