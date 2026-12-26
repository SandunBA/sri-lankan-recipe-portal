import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api.js";

const ING_EMOJI = {
    coconut: "🥥", rice: "🍚", chicken: "🍗", fish: "🐟", onion: "🧅",
    garlic: "🧄", chilli: "🌶️", chili: "🌶️", tomato: "🍅",
};
const listOf = (data) =>
    Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
const toSlug = (text = "") =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

function CategoryIcon({ name }) {
    const slug = toSlug(name);
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [slug]);
    if (!slug || failed) return null;
    return (
        <img
            className="cat-pill-img"
            src={`/images/categories/${slug}.png`}
            alt=""
            onError={() => setFailed(true)}
        />
    );
}

function IngredientIcon({ name }) {
    const slug = toSlug(name);
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [slug]);
    if (!slug || failed) {
        return <span className="ing-icon">{ING_EMOJI[name?.toLowerCase()] || "🥣"}</span>;
    }
    return (
        <img
            className="ing-img"
            src={`/images/ingredients/${slug}.png`}
            alt={name}
            onError={() => setFailed(true)}
        />
    );
}

function RecipeCard({ r }) {
    const category = r.category_name || r.category?.name || "";
    const author = r.author_name || r.author?.username || (typeof r.author === "string" ? r.author : "");
    return (
        <Link to={`/recipes/${r.id}`} className="recipe-card">
            <div className="recipe-img">
                {r.image ? <img src={r.image} alt={r.title} /> : <span>🍛</span>}
                {category && <em className="badge">{category}</em>}
            </div>
            <h3>{r.title}</h3>
            <p className="meta">
                <b>★ {r.rating ?? r.average_rating ?? "4.8"}</b> · {r.prep_time_minutes ?? "-"}m
                {r.spice_level ? ` · ${r.spice_level}` : ""}
            </p>
            {author && <small>By {author}</small>}
        </Link>
    );
}

function AddModal({ type, onClose, onSaved }) {
    const isCat = type === "category";
    const [name, setName] = useState("");
    const [extra, setExtra] = useState(""); // description or default unit
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Name is required.");
        setLoading(true);
        setError("");
        try {
            const body = isCat
                ? { name: name.trim(), description: extra.trim() }
                : { name: name.trim(), default_unit: extra.trim() };
            const res = await api.post(isCat ? "/categories/" : "/ingredients/", body);
            onSaved(res.data);
        } catch (err) {
            const d = err.response?.data;
            if (err.response?.status === 401) setError("Please log in first.");
            else setError(d?.name?.[0] || d?.slug?.[0] || d?.detail || "Could not save. Try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="cat-overlay" onClick={onClose}>
            <form className="cat-modal" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
                <h2>Add {type}</h2>
                <input autoFocus placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
                <input
                    placeholder={isCat ? "Description (optional)" : "Default unit (g, ml, cups...)"}
                    value={extra}
                    onChange={(e) => setExtra(e.target.value)}
                />
                {error && <p className="cat-error">{error}</p>}
                <div className="row">
                    <button className="pill active" disabled={loading}>{loading ? "Saving..." : "Save"}</button>
                    <button type="button" className="pill" onClick={onClose}>Cancel</button>
                </div>
            </form>
        </div>
    );
}

export default function CategoriesPage() {
    const [categories, setCategories] = useState([]);
    const [ingredients, setIngredients] = useState([]);
    const [recipes, setRecipes] = useState([]);
    const [categoryId, setCategoryId] = useState(null);
    const [ingredientId, setIngredientId] = useState(null);
    const [search, setSearch] = useState("");
    const [modal, setModal] = useState(null); // "category" | "ingredient" | null
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadCategories = useCallback(
        () => api.get("/categories/").then((r) => setCategories(listOf(r.data))), []);

    useEffect(() => {
        loadCategories().catch(() => setError("Could not load categories."));
    }, [loadCategories]);

    // Ingredient search, no page reload (small delay while typing)
    useEffect(() => {
        const t = setTimeout(() => {
            api.get("/ingredients/", { params: search.trim() ? { search: search.trim() } : {} })
                .then((r) => setIngredients(listOf(r.data)))
                .catch(() => setError("Could not load ingredients."));
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    // Recipes grid, filtered by category and/or ingredient
    useEffect(() => {
        const params = {};
        if (categoryId) params.category = categoryId;
        if (ingredientId) params.ingredient = ingredientId;
        setLoading(true);
        api.get("/recipes/", { params })
            .then((r) => setRecipes(listOf(r.data)))
            .catch(() => setRecipes([]))
            .finally(() => setLoading(false));
    }, [categoryId, ingredientId]);

    const saved = (item) => {
        if (modal === "category") {
            setCategories((l) => [...(Array.isArray(l) ? l : []), item].sort((a, b) => (a.name || "").localeCompare(b.name || "")));
        } else {
            setIngredients((l) => [...(Array.isArray(l) ? l : []), item].sort((a, b) => (a.name || "").localeCompare(b.name || "")));
        }
        setModal(null);
    };

    return (
        <div className="categories-page">
            <style>{css}</style>
            <header className="cat-hero">
                <div>
                    <h1><span>Explore</span> Categories</h1>
                    <p>Find your favourite recipes by category or ingredient</p>
                </div>
                <button className="pill active" onClick={() => setModal("category")}>+ Add Category</button>
            </header>

            <main className="cat-content">
                {error && <p className="cat-error">{error}</p>}

                <div className="row">
                    <button className={!categoryId ? "pill active" : "pill"} onClick={() => setCategoryId(null)}>All</button>
                    {categories.map((c) => (
                        <button key={c.id} className={categoryId === c.id ? "pill active" : "pill"}
                            onClick={() => setCategoryId(c.id)}>
                            <CategoryIcon name={c.name} />
                            <span>{c.name}</span>
                        </button>
                    ))}
                </div>

                {loading ? <p>Loading recipes...</p> : recipes.length === 0 ? (
                    <p>No recipes found for this filter.</p>
                ) : (
                    <div className="recipe-grid">{recipes.map((r) => <RecipeCard key={r.id} r={r} />)}</div>
                )}

                <div className="row between">
                    <h2>Popular Ingredients</h2>
                    <div className="row">
                        <input type="search" placeholder="Search ingredients..." value={search}
                            onChange={(e) => setSearch(e.target.value)} />
                        <button className="pill active" onClick={() => setModal("ingredient")}>+ Add Ingredient</button>
                    </div>
                </div>

                <div className="ing-grid">
                    {ingredients.map((i) => (
                        <button key={i.id}
                            className={ingredientId === i.id ? "ing-card active" : "ing-card"}
                            onClick={() => setIngredientId(ingredientId === i.id ? null : i.id)}>
                            <IngredientIcon name={i.name} />
                            <strong>{i.name}{i.default_unit ? ` (${i.default_unit})` : ""}</strong>
                        </button>
                    ))}
                    {ingredients.length === 0 && <p>No ingredients found.</p>}
                </div>
            </main>

            {modal && <AddModal type={modal} onClose={() => setModal(null)} onSaved={saved} />}
        </div>
    );
}

const css = `
.categories-page { background: linear-gradient(#fdf3e7, #fbe7d0); min-height: 100vh; color: #2b1d12; }

/* Hero */
.cat-hero {
  display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;
  padding: 64px 40px; color: #fff;
  background:
    linear-gradient(90deg, rgba(30,18,8,.65), rgba(30,18,8,.25)),
    url("/images/hero.jpg") center / cover,
    #6b3d1c;
}
.cat-hero h1 { margin: 0 0 8px; font-size: 2.6rem; color: #fff; }
.cat-hero h1 span { color: #f6c445; }
.cat-hero p { margin: 0; font-size: 1.1rem; }

.cat-content { max-width: 1000px; margin: 0 auto; padding: 24px 16px 48px; }
.row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin: 20px 0; }
.row.between { justify-content: space-between; margin-top: 40px; }
.cat-content h2 { margin: 0; font-size: 1.5rem; }
.cat-error { color: #c62828; margin: 0; }

/* Pills & buttons */
.pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 10px 22px; border-radius: 999px; cursor: pointer; font-size: .95rem;
  border: 1px solid #ecd9c2; background: #f8ebdb; color: #2b1d12;
}
.cat-pill-img {
  width: 26px; height: 26px; border-radius: 50%; object-fit: contain;
  background: #fff; padding: 2px; flex-shrink: 0;
}
.pill.active { background: #d9701c; border-color: #d9701c; color: #fff; }
.pill:disabled { opacity: .6; cursor: wait; }
.cat-hero .pill, .row .pill.active { border-radius: 10px; }
.categories-page input {
  padding: 10px 14px; border: 1px solid #ecd9c2; border-radius: 10px;
  background: #fff; color: #2b1d12; min-width: 220px;
}

/* Recipe cards */
.recipe-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
.recipe-card {
  background: #fff; border-radius: 14px; overflow: hidden; padding-bottom: 14px;
  box-shadow: 0 4px 14px rgba(90,50,10,.12); text-decoration: none; color: #2b1d12;
  transition: transform .15s;
}
.recipe-card:hover { transform: translateY(-3px); }
.recipe-img { position: relative; height: 150px; display: grid; place-items: center; background: #f1d9bb; font-size: 3rem; }
.recipe-img img { width: 100%; height: 100%; object-fit: cover; }
.badge {
  position: absolute; top: 10px; left: 10px; font-style: normal; font-size: .75rem;
  background: rgba(255,255,255,.9); color: #2b1d12; padding: 3px 12px; border-radius: 999px;
}
.recipe-card h3 { margin: 12px 14px 4px; font-size: 1.05rem; }
.recipe-card .meta { margin: 0 14px; font-size: .85rem; color: #555; text-transform: capitalize; }
.recipe-card .meta b { color: #e08a00; }
.recipe-card small { display: block; margin: 4px 14px 0; color: #777; }

/* Ingredient cards */
.ing-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.ing-card {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  padding: 16px 6px; background: #fff; border: 2px solid #f1e3d0; border-radius: 12px;
  cursor: pointer; color: #2b1d12; font-size: .85rem; text-align: center;
}
.ing-card strong { font-weight: 500; }
.ing-card:hover { border-color: #e9b987; }
.ing-card.active { border-color: #d9701c; background: #fbe6d0; }
.ing-icon { font-size: 2.2rem; line-height: 1; }
.ing-img { width: 56px; height: 56px; object-fit: contain; display: block; }

/* Modal */
.cat-overlay { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; background: rgba(0,0,0,.5); }
.cat-modal { width: min(360px, 90vw); display: flex; flex-direction: column; gap: 12px; background: #fff; padding: 24px; border-radius: 16px; }
.cat-modal h2 { margin: 0; text-transform: capitalize; }
.cat-modal .row { margin: 0; }
.cat-modal input { min-width: 0; }

@media (max-width: 900px) {
  .recipe-grid { grid-template-columns: repeat(2, 1fr); }
  .ing-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 520px) {
  .cat-hero { padding: 40px 20px; }
  .cat-hero h1 { font-size: 2rem; }
}
`;