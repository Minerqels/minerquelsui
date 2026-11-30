import {
  Boxes,
  ChartLine,
  ChefHat,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Package,
  Receipt,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface ModuleDefinition {
  id: string;
  path: string;
  title: string;
  description: string;
  eyebrow: string;
  icon: LucideIcon;
  intro: string;
  capabilities: string[];
}

export interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const moduleDefinitions: ModuleDefinition[] = [
  {
    id: "materiales",
    path: "/materiales",
    title: "Materias primas",
    description: "Catálogo de ingredientes, empaques y consumibles.",
    eyebrow: "OPERACIÓN",
    icon: Package,
    intro: "Administra los materiales que utiliza la pastelería y consulta sus costos de referencia y costos actualizados por compra.",
    capabilities: ["Registrar y editar materiales", "Definir unidad base y tipo", "Consultar y actualizar costos", "Identificar datos pendientes de revisión"],
  },
  {
    id: "productos",
    path: "/productos",
    title: "Productos",
    description: "Catálogo de pasteles, pays, panes y otros productos.",
    eyebrow: "OPERACIÓN",
    icon: Boxes,
    intro: "Mantén el catálogo de productos que la pastelería ofrece y configura la información que se mostrará en cotizaciones.",
    capabilities: ["Crear y editar productos", "Asignar categoría y unidad de venta", "Definir precio de lista", "Activar o desactivar productos"],
  },
  {
    id: "recetas",
    path: "/recetas",
    title: "Recetas y plantillas",
    description: "Composición, rendimiento e instrucciones de producción.",
    eyebrow: "OPERACIÓN",
    icon: ChefHat,
    intro: "Construye plantillas reutilizables para que cada producto tenga definidos sus ingredientes, cantidades, rendimiento y cargos de producción.",
    capabilities: ["Crear plantillas nuevas", "Agregar o retirar ingredientes", "Definir cantidades y rendimiento", "Configurar mano de obra y otros cargos"],
  },
  {
    id: "inventario",
    path: "/inventario",
    title: "Inventario",
    description: "Existencias, entradas, consumos y ajustes.",
    eyebrow: "OPERACIÓN",
    icon: ClipboardList,
    intro: "Consulta las existencias calculadas de cada material y registra ajustes o movimientos que no provengan de una compra.",
    capabilities: ["Consultar existencia por material", "Registrar existencias iniciales", "Registrar ajustes y consumos", "Revisar el historial de movimientos"],
  },
  {
    id: "produccion",
    path: "/produccion",
    title: "Producción",
    description: "Preparación de productos y descuento de materiales.",
    eyebrow: "OPERACIÓN",
    icon: ChefHat,
    intro: "Registra la elaboración real de productos utilizando sus recetas y descuenta las cantidades correspondientes del inventario.",
    capabilities: ["Seleccionar una plantilla", "Indicar la cantidad a producir", "Verificar existencias disponibles", "Registrar el consumo de materiales"],
  },
  {
    id: "compras",
    path: "/compras",
    title: "Compras",
    description: "Registro de compras y recepción de materiales.",
    eyebrow: "ABASTECIMIENTO",
    icon: ShoppingCart,
    intro: "Registra las compras de ingredientes, empaques y consumibles. La base de datos utiliza estos registros para actualizar existencias y costos.",
    capabilities: ["Crear una compra", "Agregar materiales y cantidades", "Registrar proveedor y forma de pago", "Consultar compras anteriores"],
  },
  {
    id: "proveedores",
    path: "/proveedores",
    title: "Proveedores",
    description: "Directorio de proveedores y datos de contacto.",
    eyebrow: "ABASTECIMIENTO",
    icon: Truck,
    intro: "Mantén un directorio de proveedores para asociarlos con las compras y consultar sus datos de contacto.",
    capabilities: ["Registrar proveedores", "Editar datos de contacto", "Agregar notas", "Consultar compras relacionadas"],
  },
  {
    id: "cotizaciones",
    path: "/cotizaciones",
    title: "Cotizaciones",
    description: "Costos, precios sugeridos y propuestas para clientes.",
    eyebrow: "VENTAS",
    icon: FileText,
    intro: "Calcula el costo de producir uno o varios productos, define un multiplicador de precio y consulta cantidades consolidadas de materias primas.",
    capabilities: ["Cotizar una o varias unidades", "Aplicar un multiplicador personalizado", "Consultar ingredientes y cargos", "Guardar y gestionar cotizaciones"],
  },
  {
    id: "clientes",
    path: "/clientes",
    title: "Clientes",
    description: "Directorio e información de clientes.",
    eyebrow: "VENTAS",
    icon: Users,
    intro: "Administra la información de clientes y consulta sus datos asociados a cotizaciones y pedidos.",
    capabilities: ["Registrar clientes", "Editar teléfono y correo", "Agregar notas", "Consultar historial de pedidos"],
  },
  {
    id: "pedidos",
    path: "/pedidos",
    title: "Pedidos",
    description: "Fechas de entrega, estados y anticipos.",
    eyebrow: "VENTAS",
    icon: ClipboardList,
    intro: "Da seguimiento a los pedidos confirmados, sus fechas de entrega, estados de producción y pagos recibidos.",
    capabilities: ["Consultar pedidos", "Actualizar estado del pedido", "Registrar fecha y lugar de entrega", "Consultar anticipos y saldo pendiente"],
  },
  {
    id: "ventas",
    path: "/ventas",
    title: "Ventas y pagos",
    description: "Ingresos, cobros, reembolsos y saldos.",
    eyebrow: "FINANZAS",
    icon: Wallet,
    intro: "Consulta las ventas derivadas de pedidos y registra cobros o reembolsos respetando el saldo de cada pedido.",
    capabilities: ["Consultar ventas", "Registrar anticipos y abonos", "Registrar reembolsos", "Consultar métodos de pago y saldos"],
  },
  {
    id: "gastos",
    path: "/gastos",
    title: "Gastos",
    description: "Servicios, transporte, equipo y otros egresos.",
    eyebrow: "FINANZAS",
    icon: Receipt,
    intro: "Registra y clasifica los gastos del negocio. Los gastos derivados de compras se generan automáticamente y se administran desde su compra.",
    capabilities: ["Registrar gastos manuales", "Asignar categoría y forma de pago", "Consultar gastos por fecha", "Distinguir gastos de compras"],
  },
  {
    id: "sueldos",
    path: "/sueldos",
    title: "Sueldos",
    description: "Registro de pagos realizados al personal.",
    eyebrow: "FINANZAS",
    icon: Wallet,
    intro: "Registra los pagos de sueldos realmente realizados, diferenciándolos de los costos de mano de obra estimados en una receta.",
    capabilities: ["Registrar pagos", "Capturar horas y tarifa", "Asociar pagos con pedidos", "Consultar historial de pagos"],
  },
  {
    id: "finanzas",
    path: "/finanzas",
    title: "Finanzas",
    description: "Resumen mensual de ventas, costos y flujo de caja.",
    eyebrow: "FINANZAS",
    icon: ChartLine,
    intro: "Consulta indicadores financieros del negocio, distinguiendo la ganancia bruta estimada del flujo neto de caja.",
    capabilities: ["Consultar resumen mensual", "Comparar ventas y costo estimado", "Revisar gastos y sueldos", "Analizar flujo neto de caja"],
  },
];

export const navigationGroups: NavigationGroup[] = [
  {
    label: "GENERAL",
    items: [
      { label: "Resumen", path: "/", icon: LayoutDashboard },
    ],
  },
  {
    label: "OPERACIÓN",
    items: moduleDefinitions
      .filter((item) => ["inventario", "materiales", "productos", "recetas", "produccion"].includes(item.id))
      .map(({ title, path, icon }) => ({ label: title, path, icon })),
  },
  {
    label: "COMERCIAL",
    items: moduleDefinitions
      .filter((item) => ["compras", "proveedores", "cotizaciones", "clientes", "pedidos"].includes(item.id))
      .map(({ title, path, icon }) => ({ label: title, path, icon })),
  },
  {
    label: "FINANZAS",
    items: moduleDefinitions
      .filter((item) => ["ventas", "gastos", "sueldos", "finanzas"].includes(item.id))
      .map(({ title, path, icon }) => ({ label: title, path, icon })),
  },
];
