import { Router } from "express";
import { requireAdmin, requireSuperadmin } from "../middleware/adminAuth.js";
import {
  login,
  logout,
  getMe,
  changeOwnPassword,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
} from "../controllers/adminUsersController.js";
import { upload, optimizeUploadedImage } from "../middleware/upload.js";
import { uploadProductDocument, verifyPdfSignature } from "../middleware/uploadProductDocument.js";
import { uploadExcel } from "../middleware/uploadExcel.js";
import {
  listBrandsAdmin,
  getBrandAdmin,
  createBrand,
  updateBrand,
  toggleBrandStatus,
  reorderBrand,
  deleteBrand,
  listCategoriesAdmin,
  getCategoryAdmin,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
  reorderCategory,
  deleteCategory,
  listSeriesAdmin,
  getSeriesAdmin,
  createSeries,
  updateSeries,
  toggleSeriesStatus,
  reorderSeries,
  deleteSeries,
  listProductsAdmin,
  getProductAdmin,
  createProduct,
  updateProduct,
  deleteProduct,
  setProductHasPage,
  listSolutionsAdmin,
  getSolutionAdmin,
  createSolution,
  updateSolution,
  deleteSolution,
  reorderSolution,
  updateSolutionDetail,
  listCustomersAdmin,
  createCustomer,
  updateCustomer,
  reorderCustomer,
  deleteCustomer,
  listIndustriesAdmin,
  getIndustryAdmin,
  createIndustry,
  updateIndustry,
  toggleIndustryStatus,
  reorderIndustry,
  deleteIndustry,
  uploadImage,
} from "../controllers/adminController.js";
import {
  exportProductsExcel,
  downloadProductImportTemplate,
  parseProductImport,
  commitProductImport,
} from "../controllers/productImportController.js";
import { updateHomeContent } from "../controllers/homeContentController.js";
import {
  listPillarsAdmin,
  createPillar,
  updatePillar,
  deletePillar,
  togglePillarStatus,
  reorderPillar,
} from "../controllers/automationPillarsController.js";
import {
  listCareerJobsAdmin,
  createCareerJob,
  updateCareerJob,
  deleteCareerJob,
  reorderCareerJob,
} from "../controllers/careerJobsController.js";
import {
  listApplications,
  getApplication,
  updateApplicationStatus,
  deleteApplication,
  downloadResume,
} from "../controllers/careerApplicationsController.js";
import { updateSiteSettings } from "../controllers/siteSettingsController.js";
import { getDashboard } from "../controllers/dashboardController.js";
import {
  listContactRequests,
  getContactRequest,
  updateContactRequestStatus,
  deleteContactRequest,
  downloadContactAttachment,
} from "../controllers/contactRequestsController.js";
import {
  createProductDocument,
  updateProductDocument,
  deleteProductDocument,
} from "../controllers/productDocumentsController.js";
import {
  listMenuItemsAdmin,
  getMenuItemAdmin,
  createMenuItem,
  updateMenuItem,
  toggleMenuItemStatus,
  deleteMenuItem,
  reorderMenuItems,
} from "../controllers/menuController.js";
import {
  getPopupSettingsAdmin,
  updatePopupSettings,
} from "../controllers/popupsController.js";
import {
  getAboutContent,
  updateAboutContent,
  getProductsPageContent,
  updateProductsPageContent,
  getContactsPageContent,
  updateContactsPageContent,
  getFooterContent,
  updateFooterContent,
  getAutomationSolutionContent,
  updateAutomationSolutionContent,
  updateWorkPageHero,
  getCareerPageContent,
  updateCareerPageContent,
} from "../controllers/pageContentController.js";
import { timelineAdmin, statsAdmin, orgAdmin } from "../controllers/aboutUsContentController.js";

const router = Router();

// public
router.post("/admin/login", login);

// everything below requires a valid session token
router.use("/admin", requireAdmin);

router.post("/admin/logout", logout);
router.get("/admin/me", getMe);
router.put("/admin/me/password", changeOwnPassword);

// admin accounts — superadmins only
router.get("/admin/users", requireSuperadmin, listUsers);
router.post("/admin/users", requireSuperadmin, createUser);
router.put("/admin/users/:id", requireSuperadmin, updateUser);
router.delete("/admin/users/:id", requireSuperadmin, deleteUser);

router.put("/admin/home-content", updateHomeContent);

// Home page "Automation Solutions" cards (edited from /admin/home)
router.get("/admin/automation-pillars", listPillarsAdmin);
router.post("/admin/automation-pillars", createPillar);
router.put("/admin/automation-pillars/:id", updatePillar);
router.delete("/admin/automation-pillars/:id", deletePillar);
router.patch("/admin/automation-pillars/:id/status", togglePillarStatus);
router.post("/admin/automation-pillars/:id/reorder", reorderPillar);
router.put("/admin/site-settings", updateSiteSettings);

router.get("/admin/dashboard", getDashboard);

router.get("/admin/contact-requests", listContactRequests);
router.get("/admin/contact-requests/:id", getContactRequest);
router.patch("/admin/contact-requests/:id/status", updateContactRequestStatus);
router.delete("/admin/contact-requests/:id", deleteContactRequest);
router.get("/admin/contact-requests/:id/attachment", downloadContactAttachment);

router.get("/admin/menu-items", listMenuItemsAdmin);
router.get("/admin/menu-items/:id", getMenuItemAdmin);
router.post("/admin/menu-items", createMenuItem);
router.put("/admin/menu-items/reorder", reorderMenuItems);
router.put("/admin/menu-items/:id", updateMenuItem);
router.patch("/admin/menu-items/:id/status", toggleMenuItemStatus);
router.delete("/admin/menu-items/:id", deleteMenuItem);

router.get("/admin/popup", getPopupSettingsAdmin);
router.put("/admin/popup", updatePopupSettings);

router.get("/admin/about-content", getAboutContent);
router.put("/admin/about-content", updateAboutContent);

// About Us page sections (Timeline / Statistics / Organization Structure)
for (const [segment, h] of [
  ["timeline", timelineAdmin],
  ["statistics", statsAdmin],
  ["organization", orgAdmin],
]) {
  const base = `/admin/aboutus/${segment}`;
  router.get(base, h.list);
  router.post(base, h.create);
  router.get(`${base}/:id`, h.get);
  router.put(`${base}/:id`, h.update);
  router.patch(`${base}/:id/status`, h.toggleStatus);
  router.post(`${base}/:id/reorder`, h.reorder);
  router.delete(`${base}/:id`, h.remove);
}

router.get("/admin/products-page-content", getProductsPageContent);
router.put("/admin/products-page-content", updateProductsPageContent);

router.get("/admin/contacts-page-content", getContactsPageContent);
router.put("/admin/contacts-page-content", updateContactsPageContent);
router.get("/admin/career-page-content", getCareerPageContent);
router.get("/admin/career-jobs", listCareerJobsAdmin);
router.post("/admin/career-jobs", createCareerJob);
router.put("/admin/career-jobs/:id", updateCareerJob);
router.delete("/admin/career-jobs/:id", deleteCareerJob);
router.post("/admin/career-jobs/:id/reorder", reorderCareerJob);
router.get("/admin/career-applications", listApplications);
router.get("/admin/career-applications/:id", getApplication);
router.patch("/admin/career-applications/:id/status", updateApplicationStatus);
router.delete("/admin/career-applications/:id", deleteApplication);
router.get("/admin/career-applications/:id/resume", downloadResume);
router.put("/admin/career-page-content", updateCareerPageContent);

router.get("/admin/footer-content", getFooterContent);
router.put("/admin/footer-content", updateFooterContent);

router.get("/admin/automation-solution-content", getAutomationSolutionContent);
router.put("/admin/automation-solution-content", updateAutomationSolutionContent);
router.put("/admin/work-page-hero", updateWorkPageHero);

router.get("/admin/brands", listBrandsAdmin);
router.get("/admin/brands/:id", getBrandAdmin);
router.post("/admin/brands", createBrand);
router.put("/admin/brands/:id", updateBrand);
router.patch("/admin/brands/:id/status", toggleBrandStatus);
router.post("/admin/brands/:id/reorder", reorderBrand);
router.delete("/admin/brands/:id", deleteBrand);

router.get("/admin/categories", listCategoriesAdmin);
router.get("/admin/categories/:id", getCategoryAdmin);
router.post("/admin/categories", createCategory);
router.put("/admin/categories/:id", updateCategory);
router.patch("/admin/categories/:id/status", toggleCategoryStatus);
router.post("/admin/categories/:id/reorder", reorderCategory);
router.delete("/admin/categories/:id", deleteCategory);

router.get("/admin/series", listSeriesAdmin);
router.get("/admin/series/:id", getSeriesAdmin);
router.post("/admin/series", createSeries);
router.put("/admin/series/:id", updateSeries);
router.patch("/admin/series/:id/status", toggleSeriesStatus);
router.post("/admin/series/:id/reorder", reorderSeries);
router.delete("/admin/series/:id", deleteSeries);

router.get("/admin/products", listProductsAdmin);
router.get("/admin/products/export", exportProductsExcel);
router.get("/admin/products/import-template", downloadProductImportTemplate);
router.post("/admin/products/import/parse", uploadExcel.single("file"), parseProductImport);
router.post("/admin/products/import/commit", commitProductImport);
router.get("/admin/products/:id", getProductAdmin);
router.post("/admin/products", createProduct);
router.put("/admin/products/:id", updateProduct);
router.put("/admin/products/:id/page", setProductHasPage);
router.delete("/admin/products/:id", deleteProduct);
router.post(
  "/admin/products/:productId/documents",
  uploadProductDocument.single("file"),
  verifyPdfSignature,
  createProductDocument
);
router.put(
  "/admin/products/:productId/documents/:documentId",
  uploadProductDocument.single("file"),
  verifyPdfSignature,
  updateProductDocument
);
router.delete("/admin/products/:productId/documents/:documentId", deleteProductDocument);

router.get("/admin/solutions", listSolutionsAdmin);
router.get("/admin/solutions/:id", getSolutionAdmin);
router.post("/admin/solutions", createSolution);
router.put("/admin/solutions/:id", updateSolution);
router.delete("/admin/solutions/:id", deleteSolution);
router.post("/admin/solutions/:id/reorder", reorderSolution);
router.put("/admin/solutions/:id/detail", updateSolutionDetail);

router.get("/admin/customers", listCustomersAdmin);
router.post("/admin/customers", createCustomer);
router.put("/admin/customers/:id", updateCustomer);
router.post("/admin/customers/:id/reorder", reorderCustomer);
router.delete("/admin/customers/:id", deleteCustomer);

router.get("/admin/industries", listIndustriesAdmin);
router.get("/admin/industries/:id", getIndustryAdmin);
router.post("/admin/industries", createIndustry);
router.put("/admin/industries/:id", updateIndustry);
router.patch("/admin/industries/:id/status", toggleIndustryStatus);
router.post("/admin/industries/:id/reorder", reorderIndustry);
router.delete("/admin/industries/:id", deleteIndustry);

router.post("/admin/upload", upload.single("image"), optimizeUploadedImage, uploadImage);

export default router;
