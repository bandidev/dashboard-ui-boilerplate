import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ScreenLoader } from '@/components/feedback';
import { AppLayout } from '@/layouts';

const lazyNamed = (importer, name) =>
  lazy(() => importer().then((m) => ({ default: m[name] })));

const Dashboard = lazyNamed(() => import('./pages/dashboard/page'), 'Dashboard');
const AllStock = lazyNamed(() => import('./pages/all-stock/page'), 'AllStock');
const CurrentStock = lazyNamed(() => import('./pages/current-stock/page'), 'CurrentStock');
const InboundStock = lazyNamed(() => import('./pages/inbound-stock/page'), 'InboundStock');
const OutboundStock = lazyNamed(() => import('./pages/outbound-stock/page'), 'OutboundStock');
const StockPlanner = lazy(() => import('./pages/stock-planner/page'));
const PerProductStockPage = lazyNamed(() => import('./pages/per-product-stock/page'), 'PerProductStockPage');
const TrackShippingPage = lazy(() => import('./pages/track-shipping/page'));
const CreateShippingLabelPage = lazy(() => import('./pages/create-shipping-label/page'));
const ProductList = lazy(() => import('./pages/product-list/page'));
const ProductDetailsPage = lazyNamed(() => import('./pages/product-details/page'), 'ProductDetailsPage');
const CreateProductPage = lazy(() => import('./pages/create-product/page'));
const ManageVariantsPage = lazyNamed(() => import('./pages/manage-variants/page'), 'ManageVariantsPage');
const EditProductPage = lazyNamed(() => import('./pages/edit-product/page'), 'EditProductPage');
const ProductInfoPage = lazyNamed(() => import('./pages/product-info/page'), 'ProductInfoPage');
const CategoryList = lazyNamed(() => import('./pages/category-list/page'), 'CategoryList');
const CategoryDetails = lazyNamed(() => import('./pages/category-details/page'), 'CategoryDetails');
const CreateCategoryPage = lazyNamed(() => import('./pages/create-category/page'), 'CreateCategoryPage');
const EditCategoryPage = lazy(() => import('./pages/edit-category/page'));
const OrderList = lazyNamed(() => import('./pages/order-list/page'), 'OrderList');
const OrderListProducts = lazyNamed(() => import('./pages/order-list-products/page'), 'OrderListProducts');
const OrderDetailsPage = lazy(() => import('./pages/order-details/page'));
const OrderTrackingPage = lazyNamed(() => import('./pages/order-tracking/page'), 'OrderTrackingPage');
const CustomerList = lazyNamed(() => import('./pages/customer-list/page'), 'CustomerList');
const CustomerListDetails = lazyNamed(() => import('./pages/customer-list-details/page'), 'CustomerListDetails');
const SettingsModal = lazyNamed(() => import('./pages/settings-modal/page'), 'SettingsModal');

function withSuspense(element) {
  return <Suspense fallback={<ScreenLoader />}>{element}</Suspense>;
}

export default function StoreInventoryFeature() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={withSuspense(<Dashboard />)} />
        <Route path="dark-sidebar" element={withSuspense(<Dashboard />)} />
        <Route path="all-stock" element={withSuspense(<AllStock />)} />
        <Route path="current-stock" element={withSuspense(<CurrentStock />)} />
        <Route path="inbound-stock" element={withSuspense(<InboundStock />)} />
        <Route path="outbound-stock" element={withSuspense(<OutboundStock />)} />
        <Route path="stock-planner" element={withSuspense(<StockPlanner />)} />
        <Route
          path="per-product-stock"
          element={withSuspense(<PerProductStockPage />)}
        />
        <Route
          path="track-shipping"
          element={withSuspense(<TrackShippingPage />)}
        />
        <Route
          path="create-shipping-label"
          element={withSuspense(<CreateShippingLabelPage />)}
        />
        <Route path="product-list" element={withSuspense(<ProductList />)} />
        <Route
          path="product-details"
          element={withSuspense(<ProductDetailsPage />)}
        />
        <Route
          path="create-product"
          element={withSuspense(<CreateProductPage />)}
        />
        <Route
          path="manage-variants"
          element={withSuspense(<ManageVariantsPage />)}
        />
        <Route
          path="edit-product"
          element={withSuspense(<EditProductPage />)}
        />
        <Route
          path="product-info"
          element={withSuspense(<ProductInfoPage />)}
        />
        <Route path="category-list" element={withSuspense(<CategoryList />)} />
        <Route
          path="category-details"
          element={withSuspense(<CategoryDetails />)}
        />
        <Route
          path="create-category"
          element={withSuspense(<CreateCategoryPage />)}
        />
        <Route
          path="edit-category"
          element={withSuspense(<EditCategoryPage />)}
        />
        <Route path="order-list" element={withSuspense(<OrderList />)} />
        <Route
          path="order-list-products"
          element={withSuspense(<OrderListProducts />)}
        />
        <Route
          path="order-details"
          element={withSuspense(<OrderDetailsPage />)}
        />
        <Route
          path="order-tracking"
          element={withSuspense(<OrderTrackingPage />)}
        />
        <Route path="customer-list" element={withSuspense(<CustomerList />)} />
        <Route
          path="customer-list-details"
          element={withSuspense(<CustomerListDetails />)}
        />
        <Route
          path="settings-modal"
          element={withSuspense(<SettingsModal />)}
        />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
