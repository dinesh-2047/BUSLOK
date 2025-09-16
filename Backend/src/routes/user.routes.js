import { Router } from "express";
import { changeCurrentPassword, getCurrentUser,  loginUser, logoutUser, refreshAccessToken, registerUser, updateAccountDetails, updateUserAvatar, updateUserCoverImage, listPendingRoleApprovals, approveUserRole, listUsers, leaderboard, myHistory } from "../controllers/user.controller.js";
import { verifyOtp } from "../controllers/user.controller.js";
import { upload }  from "../middlewares/multer.middleware.js";
import {verifyJWT, requireAdmin} from "../middlewares/auth.middleware.js"
 
const router = Router();


router.route("/register").post(
    upload.fields([
       {
         name : "avatar",
         maxcount  :1 ,
       }, 

       {
        name : "coverImage", 
        maxCount : 1
       }
    ]),
    registerUser);


router.route("/login").post(loginUser)

//secure routes
// OTP verification route
router.route("/verify-otp").post(verifyOtp);
router.route("/logout").post(verifyJWT, logoutUser)
router.route("/refresh-token").post(refreshAccessToken)
router.route("/change-password").post(verifyJWT, changeCurrentPassword)
router.route("/current-user").get(verifyJWT, getCurrentUser);
router.route("/leaderboard").get(verifyJWT, leaderboard);
router.route("/history").get(verifyJWT, myHistory);
router.route("/").get(verifyJWT, listUsers);
router.route("/update-account").patch(verifyJWT, updateAccountDetails) 
router.route("/update-avatar").patch(verifyJWT, upload.single("avatar"), updateUserAvatar);
router.route("/cover-image").patch(verifyJWT, upload.single("coverImage"), updateUserCoverImage);
// admin role approval routes
router.route('/pending-role-approvals').get(verifyJWT, requireAdmin('admin','moderator'), listPendingRoleApprovals);
router.route('/approve-role').post(verifyJWT, requireAdmin('admin','moderator'), approveUserRole);
export default router ; 