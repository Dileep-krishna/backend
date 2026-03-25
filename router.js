const  express=require("express");
const { createMenu, getMenuTree, getMenuDetails, updateMenu, deleteMenu } = require("./controller/MenuController");

const router=express.Router()

router.post("/menus", createMenu);
router.get("/menus/tree", getMenuTree);
router.get("/menus/:id", getMenuDetails);
router.put("/menus/:id", updateMenu);
router.delete("/menus/:id", deleteMenu);

module.exports=router