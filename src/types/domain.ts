export type Id = number;
export type MaterialType = "ingrediente" | "empaque" | "consumible";
export type Unit = "g" | "ml" | "pza";
export type PaymentMethod = "efectivo" | "transferencia" | "tarjeta" | "otro";

export interface Material {
  id: Id;
  nombre: string;
  tipo: MaterialType;
  unidad_base: Unit;
  costo_inicial: number;
  costo_actual: number;
  costo_fuente: "manual" | "excel" | "compra";
  revisar_datos: boolean;
  stock_minimo: number;
  activo: boolean;
  notas: string | null;
}

export interface Product {
  id: Id;
  nombre: string;
  categoria: string;
  unidad_venta: string;
  precio_lista: number;
  activo: boolean;
  notas: string | null;
}

export interface Recipe {
  id: Id;
  nombre: string;
  producto_id: Id | null;
  rendimiento: number;
  unidad_rendimiento: string;
  horas_estimadas: number | null;
  instrucciones: string | null;
  origen: string | null;
  necesita_revision: boolean;
  activa: boolean;
}

export interface RecipeIngredient {
  id?: Id;
  receta_id?: Id;
  material_id: Id;
  cantidad_base: number;
  notas?: string | null;
  material?: Material;
}

export interface RecipeCharge {
  id?: Id;
  receta_id?: Id;
  concepto: string;
  categoria: "mano_obra" | "luz" | "agua" | "gas" | "empaque" | "transporte" | "decoracion" | "otro";
  cantidad: number;
  costo_unitario: number;
}

export interface Provider {
  id: Id;
  nombre: string;
  contacto: string | null;
  notas: string | null;
}

export interface Client {
  id: Id;
  nombre: string;
  telefono: string | null;
  correo: string | null;
  notas: string | null;
  creado_en?: string;
}

export interface InventoryRow {
  material_id: Id;
  nombre: string;
  unidad_base: Unit;
  existencia_base: number;
  tipo?: MaterialType;
  activo?: boolean;
  stock_minimo?: number;
}

export interface Purchase {
  id: Id;
  fecha: string;
  proveedor_id: Id | null;
  metodo_pago: PaymentMethod;
  referencia: string | null;
  notas: string | null;
  proveedor?: string;
  total?: number;
  detalles?: PurchaseDetail[];
}

export interface PurchaseDetail {
  id?: Id;
  compra_id?: Id;
  material_id: Id;
  cantidad_base: number;
  importe: number;
  material?: Material;
}

export interface Quote {
  cotizacion_id: Id;
  cliente_id: Id | null;
  estado: "borrador" | "enviada" | "rechazada" | "vencida" | "convertida";
  fecha: string;
  precio_venta: number;
  costo_ingredientes: number;
  costo_otros: number;
  costo_estimado: number;
  ganancia_estimada: number;
  margen_estimado_pct: number | null;
  multiplicador?: number;
}

export interface OrderSummary {
  pedido_id: Id;
  cliente: string;
  producto: string;
  cantidad_total: number;
  costo_del_pedido: number;
  anticipo: number;
  resta: number;
  total_pagado: number;
  fecha_entrega: string;
  lugar_entrega: string | null;
  hora_entrega: string | null;
  notas_pedido: string | null;
  estado_pedido: "confirmado" | "en_produccion" | "listo" | "entregado" | "cancelado";
  estado_pago: "cancelado" | "pendiente" | "saldado" | "parcial";
}

export interface SaleDetail {
  venta_id: Id;
  pedido_id: Id;
  cliente: string;
  monto_venta: number;
  tipo_pago: string;
  fecha_venta: string;
  fecha_entrega: string;
  estado: string;
  total_pagado: number;
  resta: number;
  estado_pago: string;
  costo_estimado: number;
  ganancia_estimada: number;
}

export interface MonthlyFinance {
  mes: string;
  ventas: number;
  costo_produccion_estimado: number;
  ganancia_bruta_estimada: number;
  cobros_netos: number;
  gastos: number;
  sueldos: number;
  flujo_neto_caja: number;
}

export interface ProductionRun {
  id: Id;
  receta_id: Id | null;
  producto_id: Id | null;
  cantidad_producida: number;
  unidad_rendimiento: string;
  fecha: string;
  notas: string | null;
  creado_en: string;
  receta?: Recipe;
  producto?: Product;
}
