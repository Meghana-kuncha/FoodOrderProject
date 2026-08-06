import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import { getMenus, addItemToMenu, createMenu } from "../redux/actions/menuActions"; // ✅ FIXED IMPORT
import { getRestaurants } from "../redux/actions/restaurantAction";
import Fooditem from "./Fooditem";
import axios from "axios";
console.log("MENU COMPONENT LOADED");

const Menu = () => {
  const { id } = useParams();
  const dispatch = useDispatch();

  const { menus, menuId, loading, error, addingItem, addError } = useSelector(
    
    (state) => state.menus
  );

  const { isAuthenticated, user } = useSelector((state) => state.user);
  console.log("Authenticated:", isAuthenticated);
  console.log("User:", user);

  const [showMenuCreate, setShowMenuCreate] = useState(false);
  const [newMenuCategory, setNewMenuCategory] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [itemToAdd, setItemToAdd] = useState({ category: "", foodItemId: "" });
  const [availableItems, setAvailableItems] = useState([]);
  const [creatingFood, setCreatingFood] = useState(false);

  const [newFood, setNewFood] = useState({
    name: "",
    price: "",
    description: "",
    stock: "",
    imageUrl: "",
  });
  const [review, setReview] = useState({
  name: "",
  rating: 5,
  Comment: "",
});
  const [showAIBox, setShowAIBox] = useState(false);
  const [userPrompt, setUserPrompt] = useState("");
  const [aiResult, setAIResult] = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    dispatch(getMenus(id));
    dispatch(getRestaurants());
  }, [dispatch, id]);

  // fetch food items
  const fetchItems = async () => {
    try {
      const { data } = await axios.get(`/api/v1/eats/items/${id}`);
      setAvailableItems(data.data);
    } catch (err) {
      console.error("failed to load items", err);
    }
  };

  // FIXED createMenu
  const submitMenuCreation = async (e) => {
    e.preventDefault();
    if (!newMenuCategory) return;

    const result = await dispatch(
      createMenu({ restaurantId: id, category: newMenuCategory })
    );

    if (createMenu.fulfilled.match(result)) {
      dispatch(getMenus(id)); // optional refresh
      setShowMenuCreate(false);
      setNewMenuCategory("");
    }
  };

  const submitNewFood = async (e) => {
  e.preventDefault();

  try {
    setCreatingFood(true);

    const payload = {
      ...newFood,
      price: parseFloat(newFood.price) || 0,
      stock: parseInt(newFood.stock) || 0,
      restaurant: id,
    };

    const { data } = await axios.post(
      "/api/v1/eats/item",
      payload,
      {
        headers: {
          "Content-Type": "application/json",
        },
        withCredentials: true,
      }
    );

    const created = data.data;

    setAvailableItems((prev) => [...prev, created]);

    setItemToAdd({
      ...itemToAdd,
      foodItemId: created._id,
    });

    setCreatingFood(false);

    setNewFood({
      name: "",
      price: "",
      description: "",
      stock: "",
      imageUrl: "",
    });

    return created;
  } catch (err) {
    console.error("Unable to create food item:", err);

    alert(err.response?.data?.message || err.message);

    setCreatingFood(false);

    return null;
  }
};
  const menuItems = menus.flatMap((menu) =>
  (menu.items || []).map((item) => ({
    name: item.name,
    price: item.price,
    description: item.description,
    category: menu.category,
  }))
);
  const askAI = async () => {
    if (!userPrompt.trim()) {
    return alert("Please enter what you want.");
  }

  try {
    setLoadingAI(true);

    const { data } = await axios.post(
      "/api/v1/ai/recommend-food",
      {
        menu: menuItems,
        userPrompt,
      },
      { withCredentials: true }
    );

    setAIResult(data.data.recommendations);
  } catch (err) {
    console.error(err);
    alert("AI Recommendation failed");
  } finally {
    setLoadingAI(false);
  }
};

const submitReview = async (e) => {
  e.preventDefault();

  try {
    await axios.put(
      `/api/v1/ai/stores/${id}/review`,
      review,
      { withCredentials: true }
    );

    alert("Review submitted successfully!");

    setReview({
      name: "",
      rating: 5,
      Comment: "",
    });

    dispatch(getRestaurants());
  } catch (err) {
    console.error(err);
    alert(err.response?.data?.message || "Unable to submit review");
  }
};


  return (
    <div>
      {loading ? (
        <p>Loading menus...</p>
      ) : error ? (
        <p>Error: {error}</p>
      ) : menus && menus.length > 0 ? (
        menus.map((menu) => {
          const deleteMenu = async () => {
            if (!window.confirm("Delete this menu category?")) return;
            try {
              await axios.delete(
                `/api/v1/eats/stores/${id}/menus/${menu._id}`,
                {
                  withCredentials: true,
                }
              );
              dispatch(getMenus(id));
            } catch (err) {
              console.error(err);
              alert(err.response?.data?.message || "Unable to delete menu");
            }
          };

          return (
            <div key={menu._id}>
              <div className="d-flex align-items-center">
                <h2 className="mr-2">{menu.category}</h2>

                {isAuthenticated && user && user.role === "admin" && (
                  <>
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => {
                        setItemToAdd({
                          category: menu.category,
                          foodItemId: "",
                        });
                        fetchItems();
                        setShowAddModal(true);
                      }}
                    >
                      + item
                    </button>

                    <button
                      className="btn btn-sm btn-danger ml-2"
                      onClick={deleteMenu}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>

              <hr />

              {menu.items && menu.items.length > 0 ? (
                <div className="row">
                  {menu.items.map((fooditem) => (
                    <Fooditem
                      key={fooditem._id}
                      fooditem={fooditem}
                      restaurant={id}
                    />
                  ))}
                </div>
              ) : (
                <p>No menus available</p>
              )}
            </div>
          );
        })
      ) : (
        <p> No menus Available</p>
      )}

      {/* Admin controls */}
{isAuthenticated && user && user.role === "admin" && (
  <div className="my-3">
    <button
      className="btn btn-primary"
      onClick={() => setShowMenuCreate(true)}
    >
      + Add Menu
    </button>
  </div>
)}

{/* AI recommendation for users */}
<div className="my-3">
  <button
    className="btn btn-success"
    onClick={() => setShowAIBox(true)}
  >
    🤖 Ask AI
  </button>
</div>


      {/* create menu modal */}
      {showMenuCreate && (
        <div className="create-modal">
          <div className="create-content">
            <h3>Create Menu Category</h3>

            <form onSubmit={submitMenuCreation}>
              <div className="form-group">
                <label>Category Name</label>
                <input
                  type="text"
                  value={newMenuCategory}
                  onChange={(e) => setNewMenuCategory(e.target.value)}
                  required
                />
              </div>

              <button className="btn btn-primary" type="submit">
                Create
              </button>

              <button
                className="btn btn-secondary ml-2"
                type="button"
                onClick={() => setShowMenuCreate(false)}
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}

      {/* add item modal */}
      {showAddModal && (
        <div className="create-modal">
          <div className="create-content">
            <h3>Add Food Item</h3>

            {addError && <p className="text-danger">{addError}</p>}

            <form
              onSubmit={async (e) => {
                e.preventDefault();

                const created = await submitNewFood(e);

                if (created && created._id) {
                  dispatch(
                    addItemToMenu({
                      menuId,
                      category: itemToAdd.category,
                      foodItemId: created._id,
                      restaurantId: id,
                    })
                  ).then(() => {
                    dispatch(getMenus(id)); // optional refresh
                    setShowAddModal(false);
                  });
                }
              }}
            >
              <div className="form-group">
                <label>Menu Category</label>

                <select
                  value={itemToAdd.category}
                  onChange={(e) =>
                    setItemToAdd({
                      ...itemToAdd,
                      category: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select</option>
                  {menus.map((m) => (
                    <option key={m._id} value={m.category}>
                      {m.category}
                    </option>
                  ))}
                </select>
              </div>

              <h5 className="mt-3">Create New Food Item</h5>

              <div className="form-group">
                <input
                  type="text"
                  placeholder="Name"
                  value={newFood.name}
                  onChange={(e) =>
                    setNewFood({ ...newFood, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group d-flex align-items-center">
                <input
                  type="number"
                  placeholder="Price"
                  value={newFood.price}
                  onChange={(e) =>
                    setNewFood({ ...newFood, price: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group d-flex align-items-center">
                <input
                  type="text"
                  placeholder="Description"
                  value={newFood.description}
                  onChange={(e) =>
                    setNewFood({
                      ...newFood,
                      description: e.target.value,
                    })
                  }
                  required
                />

                <button
                  type="button"
                  className="btn btn-sm btn-info ml-2"
                  onClick={async () => {
                    if (!newFood.name) return alert("Enter name first");

                    try {
                      const { data } = await axios.post(
                        "/api/v1/ai/generate-food-ai",
                        {
                          name: newFood.name,
                          category: itemToAdd.category || "",
                          spiceLevel: "Medium",
                          price: newFood.price || 0,
                        },
                        { withCredentials: true }
                      );

                      setNewFood({
                        ...newFood,
                        description: data.data.description,
                      });
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                >
                  AI desc
                </button>
              </div>

              <div className="form-group">
                <input
                  type="number"
                  placeholder="Stock"
                  value={newFood.stock}
                  onChange={(e) =>
                    setNewFood({ ...newFood, stock: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <input
                  type="text"
                  placeholder="Image URL"
                  value={newFood.imageUrl}
                  onChange={(e) =>
                    setNewFood({ ...newFood, imageUrl: e.target.value })
                  }
                />
              </div>

              <button className="btn btn-primary" type="submit">
                Add
              </button>

              <button
                className="btn btn-secondary ml-2"
                type="button"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
      

      {/* 🤖 AI Popup */}
{showAIBox && (
  <div className="create-modal">
    <div className="create-content">
      <h3>Ask AI</h3>

      <textarea
        className="form-control"
        rows="4"
        placeholder="Example: Recommend a spicy dinner under ₹300"
        value={userPrompt}
        onChange={(e) => setUserPrompt(e.target.value)}
      />

      <button
        className="btn btn-primary mt-3"
        onClick={askAI}
        disabled={loadingAI}
      >
        {loadingAI ? "Thinking..." : "Ask AI"}
      </button>

      <button
        className="btn btn-secondary mt-3 ml-2"
        onClick={() => setShowAIBox(false)}
      >
        Close
      </button>

      {aiResult && (
        <div className="mt-3">
          {aiResult.map((item, index) => (
            <div key={index} className="card p-3 mb-2">
              <h5>🍽 {item.name}</h5>

              <p>
                <b>Reason:</b> {item.reason}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
)}

{/* ⭐ Leave a Review */}
<hr className="mt-5" />

<h3>⭐ Leave a Review</h3>

<form onSubmit={submitReview} className="mt-3">
  <div className="form-group">
    <input
      type="text"
      className="form-control"
      placeholder="Your Name"
      value={review.name}
      onChange={(e) =>
        setReview({ ...review, name: e.target.value })
      }
      required
    />
  </div>

  <div className="form-group mt-2">
    <select
      className="form-control"
      value={review.rating}
      onChange={(e) =>
        setReview({
          ...review,
          rating: Number(e.target.value),
        })
      }
    >
      <option value={5}>⭐⭐⭐⭐⭐ (5)</option>
      <option value={4}>⭐⭐⭐⭐ (4)</option>
      <option value={3}>⭐⭐⭐ (3)</option>
      <option value={2}>⭐⭐ (2)</option>
      <option value={1}>⭐ (1)</option>
    </select>
  </div>

  <div className="form-group mt-2">
    <textarea
      className="form-control"
      rows="4"
      placeholder="Write your review..."
      value={review.Comment}
      onChange={(e) =>
        setReview({
          ...review,
          Comment: e.target.value,
        })
      }
      required
    />
  </div>

  <button
    type="submit"
    className="btn btn-primary mt-3"
  >
    Submit Review
  </button>
</form>

</div>
  );
};

export default Menu;