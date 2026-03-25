const Menu = require("../models/Menu");

// ================== HELPER: BUILD TREE ==================
const buildTree = (menus, parentId = null) => {
  return menus
    .filter(m => String(m.parentId) === String(parentId))
    .map(m => ({
      ...m._doc,
      children: buildTree(menus, m._id)
    }));
};

// ================== HELPER: GET DESCENDANTS ==================
const getDescendants = (menus, id) => {
  const children = menus.filter(m => String(m.parentId) === String(id));
  return children.concat(
    ...children.map(child => getDescendants(menus, child._id))
  );
};

// ================== CREATE MENU / ITEM ==================
exports.createMenu = async (req, res) => {
  try {
    const { name, description, price, type, parentId } = req.body;

    // Validation
    if (!name || !type) {
      return res.status(400).json({
        success: false,
        message: "Name and type are required"
      });
    }

    if (type === "item" && !price) {
      return res.status(400).json({
        success: false,
        message: "Price is required for items"
      });
    }

    // Validate parent
    if (parentId) {
      const parent = await Menu.findById(parentId);

      if (!parent) {
        return res.status(404).json({
          success: false,
          message: "Parent menu not found"
        });
      }

      if (parent.type !== "menu") {
        return res.status(400).json({
          success: false,
          message: "Items can only be added under menus"
        });
      }
    }

    const newMenu = await Menu.create({
      name,
      description,
      price,
      type,
      parentId: parentId || null
    });

    res.status(201).json({
      success: true,
      message: `${type} created successfully`,
      data: newMenu
    });

  } catch (err) {
    console.error("CREATE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Error creating menu",
      error: err.message
    });
  }
};

// ================== GET ALL MENUS (FLAT) ==================
exports.getAllMenus = async (req, res) => {
  try {
    const menus = await Menu.find({ isActive: true }).sort({ order: 1 });

    res.json({
      success: true,
      count: menus.length,
      data: menus
    });

  } catch (err) {
    console.error("GET ALL ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch menus"
    });
  }
};

// ================== GET TREE (🔥 MAIN FEATURE) ==================
exports.getMenuTree = async (req, res) => {
  try {
    const menus = await Menu.find({ isActive: true }).sort({ order: 1 });

    const tree = buildTree(menus);

    res.json({
      success: true,
      data: tree
    });

  } catch (err) {
    console.error("TREE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch menu tree"
    });
  }
};

// ================== GET MENU DETAILS (CLICK MENU) ==================
exports.getMenuDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const menu = await Menu.findById(id);

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu not found"
      });
    }

    const children = await Menu.find({ parentId: id });

    const subMenus = children.filter(c => c.type === "menu");
    const items = children.filter(c => c.type === "item");

    res.json({
      success: true,
      data: {
        ...menu._doc,
        subMenus,
        items
      }
    });

  } catch (err) {
    console.error("DETAIL ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Error fetching menu details"
    });
  }
};

// ================== UPDATE MENU / ITEM ==================
exports.updateMenu = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await Menu.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Menu not found"
      });
    }

    res.json({
      success: true,
      message: "Updated successfully",
      data: updated
    });

  } catch (err) {
    console.error("UPDATE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Update failed",
      error: err.message
    });
  }
};

// ================== DELETE MENU (WITH CHILDREN 🔥) ==================
exports.deleteMenu = async (req, res) => {
  try {
    const { id } = req.params;

    const allMenus = await Menu.find();

    const descendants = getDescendants(allMenus, id);

    const idsToDelete = [id, ...descendants.map(d => d._id)];

    await Menu.deleteMany({ _id: { $in: idsToDelete } });

    res.json({
      success: true,
      message: `Deleted ${idsToDelete.length} item(s)`
    });

  } catch (err) {
    console.error("DELETE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Delete failed",
      error: err.message
    });
  }
};

// ================== MOVE MENU / ITEM ==================
exports.moveMenu = async (req, res) => {
  try {
    const { id } = req.params;
    const { newParentId } = req.body;

    const menu = await Menu.findById(id);

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu not found"
      });
    }

    // Validate new parent
    if (newParentId) {
      const parent = await Menu.findById(newParentId);

      if (!parent) {
        return res.status(404).json({
          success: false,
          message: "New parent not found"
        });
      }

      if (parent.type !== "menu") {
        return res.status(400).json({
          success: false,
          message: "Parent must be a menu"
        });
      }

      // Prevent circular nesting
      if (String(id) === String(newParentId)) {
        return res.status(400).json({
          success: false,
          message: "Cannot move into itself"
        });
      }

      const allMenus = await Menu.find();
      const descendants = getDescendants(allMenus, id);

      if (descendants.some(d => String(d._id) === String(newParentId))) {
        return res.status(400).json({
          success: false,
          message: "Cannot move into its own child"
        });
      }
    }

    const updated = await Menu.findByIdAndUpdate(
      id,
      { parentId: newParentId || null },
      { new: true }
    );

    res.json({
      success: true,
      message: "Moved successfully",
      data: updated
    });

  } catch (err) {
    console.error("MOVE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Move failed",
      error: err.message
    });
  }
};

// ================== SEARCH ==================
exports.searchMenus = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Search query required"
      });
    }

    const results = await Menu.find({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } }
      ]
    });

    res.json({
      success: true,
      count: results.length,
      data: results
    });

  } catch (err) {
    console.error("SEARCH ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Search failed"
    });
  }
};