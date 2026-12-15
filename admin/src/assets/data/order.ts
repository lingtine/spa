export const orderStatus = [
  {
    id: 1,
    name: 'Draft',
    value: 'DRAFT',
    label: 'orders.status.DRAFT',
    icon: 'mdi:receipt-text-pending',
  },
  {
    id: 2,
    name: 'Estimating',
    value: 'ESTIMATING',
    label: 'orders.status.ESTIMATING',
    icon: 'ic:round-pending',
  },
  {
    id: 3,
    name: 'Pending',
    value: 'PENDING',
    label: 'orders.status.PENDING',
    icon: 'stash:invoice',
  },
  {
    id: 4,
    name: 'Confirmed',
    value: 'CONFIRMED',
    label: 'orders.status.CONFIRMED',
    icon: 'material-symbols:car-gear-rounded',
  },
  {
    id: 5,
    name: 'Processing',
    value: 'PROCESSING',
    label: 'orders.status.PROCESSING',
    icon: 'material-symbols:garage-check',
  },

  {
    id: 6,
    name: 'Ready',
    value: 'READY',
    label: 'orders.status.READY',
    icon: 'fluent-mdl2:completed-solid',
  },

  {
    id: 7,
    name: 'Completed',
    value: 'COMPLETED',
    label: 'orders.status.COMPLETED',
    icon: 'material-symbols:cancel',
  },
  {
    id: 8,
    name: 'Cancelled',
    value: 'CANCELED',
    label: 'orders.status.CANCELLED',
    icon: 'material-symbols:cancel',
  },
];

export const orderDeliveryMethod = [
  {
    id: 1,
    name: 'Shipping',
    value: 'SHIPPING',
    label: 'orders.deliveryMethod.SHIPPING',
  },
  {
    id: 2,
    name: 'Pickup',
    value: 'PICKUP',
    label: 'orders.deliveryMethod.PICKUP',
  },
];

export const orderPaymentMethod = [
  {
    id: 1,
    name: 'Cash',
    value: 'CASH',
    label: 'orders.paymentMethod.CASH',
  },
  {
    id: 2,
    name: 'Bank Transfer',
    value: 'BANK_TRANSFER',
    label: 'orders.paymentMethod.BANK_TRANSFER',
  },
  {
    id: 3,
    name: 'Credit Card',
    value: 'CREDIT_CARD',
    label: 'orders.paymentMethod.CREDIT_CARD',
  },
  {
    id: 4,
    name: 'Credit Card',
    value: 'CREDIT_CARD',
    label: 'orders.paymentMethod.CREDIT_CARD',
  },
  {
    id: 5,
    name: 'VNPay',
    value: 'VNPAY',
    label: 'orders.paymentMethod.VNPAY',
  },
  {
    id: 6,
    name: 'Momo',
    value: 'MOMO',
    label: 'orders.paymentMethod.MOMO',
  },
  {
    id: 7,
    name: 'WALLET',
    value: 'WALLET',
    label: 'orders.paymentMethod.WALLET',
  },
  {
    id: 8,
    name: 'COD',
    value: 'COD',
    label: 'orders.paymentMethod.COD',
  },
];

export const orderPaymentStatus = [
  {
    id: 1,
    name: 'Pending',
    value: 'PENDING',
    label: 'orders.paymentStatus.PENDING',
  },
  {
    id: 2,
    name: 'Partial',
    value: 'PARTIAL',
    label: 'orders.paymentStatus.PARTIAL',
  },
  {
    id: 3,
    name: 'Paid',
    value: 'PAID',
    label: 'orders.paymentStatus.PAID',
  },
  {
    id: 4,
    name: 'Refunded',
    value: 'REFUNDED',
    label: 'orders.paymentStatus.REFUNDED',
  },
];

export const orderItemType = [
  {
    id: 1,
    name: 'Product',
    value: 'PRODUCT',
    label: 'orders.itemType.PRODUCT',
  },
  {
    id: 2,
    name: 'Service',
    value: 'SERVICE',
    label: 'orders.itemType.SERVICE',
  },
];

export const orderShippingType = [
  {
    id: 1,
    name: 'Manual',
    value: 'MANUAL',
    label: 'orders.shippingType.MANUAL',
  },
  {
    id: 2,
    name: 'Ahamove',
    value: 'AHAMOVE',
    label: 'orders.shippingType.AHAMOVE',
  },
];

export const orderDeliveryStatus = [
  {
    id: 1,
    name: 'Pending',
    value: 'PENDING',
    label: 'orders.deliveryStatus.PENDING',
    icon: 'mdi:receipt-text-pending',
  },
  {
    id: 2,
    name: 'PREPARING',
    value: 'PREPARING',
    label: 'orders.deliveryStatus.PREPARING',
    icon: 'ic:round-pending',
  },
  {
    id: 3,
    name: 'Finding Driver',
    value: 'ASSIGNING',
    label: 'orders.deliveryStatus.ASSIGNING',
    icon: 'mdi:receipt-text-pending',
  },
  {
    id: 4,
    name: 'Tài xế đã xác nhận',
    value: 'ACCEPTED',
    label: 'orders.deliveryStatus.ACCEPTED',
    icon: 'material-symbols:car-gear-rounded',
  },
  {
    id: 5,
    name: 'Tài xế đang giao',
    value: 'IN PROCESS',
    label: 'orders.deliveryStatus.IN_PROCESS',
    icon: 'material-symbols:car-gear-rounded',
  },
  {
    id: 6,
    name: 'Hoàn thành',
    value: 'COMPLETED',
    label: 'orders.deliveryStatus.COMPLETED',
    icon: 'material-symbols:car-gear-rounded',
  },
  {
    id: 7,
    name: 'Đã hủy',
    value: 'CANCELLED',
    label: 'orders.deliveryStatus.CANCELED',
    icon: 'material-symbols:cancel',
  },
];
export const orderWholesaleSupplierStatus = [
  {
    id: 1,
    name: 'Pending',
    value: 'PENDING',
    label: 'orders.supplierStatus.PENDING',
    icon: 'stash:invoice',
  },
  {
    id: 2,
    name: 'Confirmed',
    value: 'CONFIRMED',
    label: 'orders.supplierStatus.CONFIRMED',
    icon: 'material-symbols:car-gear-rounded',
  },
  {
    id: 3,
    name: 'Completed',
    value: 'COMPLETED',
    label: 'orders.supplierStatus.COMPLETED',
    icon: 'fluent-mdl2:completed-solid',
  },
  {
    id: 4,
    name: 'Cancelled',
    value: 'CANCELED',
    label: 'orders.supplierStatus.CANCELED',
    icon: 'material-symbols:cancel',
  },
];

export const ITEM_PRODUCT_STATUS = [
  { value: 'PENDING', label: 'orders.fields.itemsProductStatus.pending', color: 'info' },
  { value: 'PROCESSING', label: 'orders.fields.itemsProductStatus.processing', color: 'warning' },
  { value: 'COMPLETED', label: 'orders.fields.itemsProductStatus.completed', color: 'success' },
  { value: 'CANCELED', label: 'orders.fields.itemsProductStatus.canceled', color: 'error' },
];

export const ITEM_SERVICE_STATUS = [
  { value: 'PENDING', label: 'orders.fields.itemsServiceStatus.pending', color: 'info' },
  { value: 'PROCESSING', label: 'orders.fields.itemsServiceStatus.processing', color: 'warning' },
  { value: 'COMPLETED', label: 'orders.fields.itemsServiceStatus.completed', color: 'success' },
  { value: 'CANCELED', label: 'orders.fields.itemsServiceStatus.canceled', color: 'error' },
];
