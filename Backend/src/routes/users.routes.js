import { Router } from "express";
import { addToHistory, getUserHistory, login, register } from "../controllers/users.controller.js";

 
const router = Router();
//.route to group .get, .post, .put etc req together


router.route("/login").post(login)
router.route("/register").post(register)
router.route("/add_to_activity").post(addToHistory)
router.route("/get_all_activity").get(getUserHistory)

export default router;