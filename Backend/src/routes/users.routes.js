import { Router } from "express";
import { login, register } from "../controllers/users.controller.js";
 
const router = Router();
//.route to group .get, .post, .put etc req together


router.route("/login").post(login);
router.route("/register").post(register);
router.route("/add_to_activity")
router.route("/get_all_activity")

export default router;