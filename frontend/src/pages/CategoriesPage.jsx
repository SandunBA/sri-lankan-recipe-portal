import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import "./CategoriesPage.css";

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
    const [imgFailed, setImgFailed] = useState(false);
    useEffect(() => setImgFailed(false), [r.image]);
    return (
        <Link to={`/recipes/${r.id}`} className="recipe-card">
            <div className="recipe-img">
                {r.image && !imgFailed ? (
                    <img src={r.image} alt={r.title} onError={() => setImgFailed(true)} />
                ) : (
                    <span>🍛</span>
                )}
                {category && <em className="badge">{category}</em>}
            </div>
            <h3>{r.title}</h3>
            <p className="meta">
                <b>★ {r.rating ?? r.average_rating ?? r.avg_rating ?? "4.8"}</b> · {r.prep_time_minutes ?? "-"}m
                {r.spice_level ? ` · ${r.spice_level}` : ""}
            </p>
            {author && <small>By {author}</small>}
        </Link>
    );
}

function AddModal({ type, isAuthenticated, onClose, onSaved }) {
    const isCat = type === "category";
    const [name, setName] = useState("");
    const [extra, setExtra] = useState(""); // description or default unit
    const [error, setError] = useState(isAuthenticated ? "" : "Please log in first.");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!isAuthenticated) {
            setError("Please log in first.");
        }
    }, [isAuthenticated]);

    const submit = async (e) => {
        e.preventDefault();
        if (!isAuthenticated) return setError("Please log in first.");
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
    const auth = useAuth();
    const isAuthenticated = Boolean(auth?.isAuthenticated);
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

            {modal && (
                <AddModal
                    type={modal}
                    isAuthenticated={isAuthenticated}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}