import { Router } from "express";
import * as apiController from "../controllers/api.controller.js";

const router = Router();

router.post("/sessions", apiController.createSession);
router.get("/sessions/:uuid", apiController.getSession);
router.patch("/sessions/:uuid", apiController.updateSession);
router.get("/sessions/:uuid/requests", apiController.listRequests);
router.get("/sessions/:uuid/requests/:id", apiController.getRequest);
router.delete("/sessions/:uuid/requests", apiController.clearRequests);

export default router;
