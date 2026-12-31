import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import RecipeCard, { formatSpiceLabel, getSpiceTone } from '../components/RecipeCard.jsx';
import api from '../services/api.js';
import './HomePage.css';

const SPICE_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'mild', label: 'Mild' },
  { value: 'medium', label: 'Medium' },
  { value: 'spicy', label: 'Spicy' },
  { value: 'extra_spicy', label: 'Extra Spicy' },
];

const REGION_OPTIONS = [
  { value: '', label: 'All Regions' },
  { value: 'Southern', label: 'Southern' },
  { value: 'Kandyan', label: 'Kandyan' },
  { value: 'Jaffna', label: 'Jaffna' },
];

const CATEGORY_EMOJI = {
  'rice-rice-dishes': '🍚',
  curries: '🍛',
  seafood: '🦐',
  sambols: '🥥',
  desserts: '🍮',
  snacks: '🥟',
};

const toSlug = (text = '') =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const extractList = (data) =>
  Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];

function CategoryCircleIcon({ name }) {
  const slug = toSlug(name);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [slug]);

  if (!slug || failed) {
    return (
      <span className="hp-cat-emoji" aria-hidden="true">
        {CATEGORY_EMOJI[slug] || '🍲'}
      </span>
    );
  }

  return (
    <img
      src={`/images/categories/${slug}.png`}
      alt={name}
      className="hp-cat-img"
      onError={() => setFailed(true)}
    />
  );
}

function FeaturedRecipeCard({ recipe }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [recipe?.image]);

  if (!recipe) {
    return (
      <div className="hp-featured-empty">
        <span className="hp-featured-empty-icon" aria-hidden="true">🍛</span>
        <h3>Recipe of the Day</h3>
        <p>
          Share a traditional Sri Lankan dish to feature it here as our community highlight.
        </p>
        <Link to="/recipes/new" className="btn btn-primary btn-sm">
          Add a Recipe →
        </Link>
      </div>
    );
  }

  const rating =
    recipe.avg_rating !== undefined && recipe.avg_rating !== null
      ? Number(recipe.avg_rating).toFixed(1)
      : '0.0';
  const spiceLabel = formatSpiceLabel(recipe.spice_level);
  const spiceTone = getSpiceTone(recipe.spice_level);

  return (
    <article className="hp-featured-card">
      <div className="hp-featured-media">
        {recipe.image && !imgFailed ? (
          <img
            src={recipe.image}
            alt={recipe.title}
            className="hp-featured-img"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="hp-featured-fallback" aria-hidden="true">
            <span>🍛</span>
          </div>
        )}
        <span className="hp-featured-label">Recipe of the Day</span>
      </div>

      <div className="hp-featured-body">
        <div className="hp-featured-tags">
          {recipe.category_name && (
            <span className="hp-tag hp-tag-cat">{recipe.category_name}</span>
          )}
          <span className={`hp-tag rc-spice-${spiceTone}`}>{spiceLabel}</span>
          {recipe.region && <span className="hp-tag hp-tag-region">{recipe.region}</span>}
        </div>

        <h3 className="hp-featured-title">{recipe.title}</h3>
        <p className="hp-featured-desc">{recipe.description}</p>

        <div className="hp-featured-meta">
          <span>
            <strong className="hp-star">★ {rating}</strong>
            {recipe.comment_count > 0 ? ` (${recipe.comment_count} reviews)` : ' (No reviews yet)'}
          </span>
          <span>⏱ {recipe.prep_time_minutes ?? '-'} min prep</span>
        </div>

        <div className="hp-featured-actions">
          <Link to={`/recipes/${recipe.id}`} className="btn btn-primary">
            View Recipe →
          </Link>
          <span className="hp-featured-author">By {recipe.author_name || 'Community Chef'}</span>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSpice, setSelectedSpice] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestIdRef = useRef(0);

  useEffect(() => {
    api
      .get('/categories/')
      .then((res) => setCategories(extractList(res.data)))
      .catch(() => setCategories([]));
  }, []);

  // Debounce typing in the search input so filtering feels instant without flooding the API
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRecipes = useCallback(async (filters) => {
    const requestId = ++requestIdRef.current;
    const params = {};
    if (filters.search) params.search = filters.search;
    if (filters.category) params.category = filters.category;
    if (filters.spice) params.spice_level = filters.spice;
    if (filters.region) params.region = filters.region;

    setLoading(true);
    setError('');
    try {
      const res = await api.get('/recipes/', { params });
      if (requestId === requestIdRef.current) {
        setRecipes(extractList(res.data));
      }
    } catch {
      if (requestId === requestIdRef.current) {
        setError('Could not load recipes right now. Please make sure the backend server is running.');
        setRecipes([]);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchRecipes({
      search: activeSearch,
      category: selectedCategory,
      spice: selectedSpice,
      region: selectedRegion,
    });
  }, [activeSearch, selectedCategory, selectedSpice, selectedRegion, fetchRecipes]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const nextSearch = searchInput.trim();
    if (nextSearch === activeSearch) {
      fetchRecipes({
        search: nextSearch,
        category: selectedCategory,
        spice: selectedSpice,
        region: selectedRegion,
      });
    } else {
      setActiveSearch(nextSearch);
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setActiveSearch('');
    setSelectedCategory(null);
    setSelectedSpice('');
    setSelectedRegion('');
  };

  const hasActiveFilters = Boolean(
    activeSearch || selectedCategory || selectedSpice || selectedRegion
  );

  const featuredRecipe = useMemo(() => {
    if (recipes.length === 0) return null;
    // Highlight the highest-rated recipe; ties keep the newest recipe (API orders by -created_at)
    return recipes.reduce((best, current) => {
      const bestRating = Number(best.avg_rating ?? 0);
      const currentRating = Number(current.avg_rating ?? 0);
      return currentRating > bestRating ? current : best;
    }, recipes[0]);
  }, [recipes]);

  const gridRecipes = useMemo(() => {
    if (!featuredRecipe) return [];
    const remaining = recipes.filter((item) => item.id !== featuredRecipe.id);
    return remaining.length > 0 ? remaining : recipes;
  }, [recipes, featuredRecipe]);

  return (
    <div className="hp-page">
      {/* 1. Hero Banner & Search Bar */}
      <section className="hp-hero">
        <div className="hp-hero-content">
          <span className="hp-eyebrow">Authentic Island Flavours</span>
          <h1>Discover the Authentic Taste of Sri Lanka</h1>
          <p>
            Explore traditional recipes, share your favourite dishes, and keep our culinary
            heritage alive.
          </p>

          <form className="hp-search-form" onSubmit={handleSearchSubmit} role="search">
            <input
              type="search"
              className="hp-search-input"
              placeholder="Search recipes, ingredients..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search recipes and ingredients"
            />
            <button type="submit" className="hp-search-btn">
              Search
            </button>
          </form>
        </div>
      </section>

      {/* 2. Dynamic Category Icon Strip */}
      <section className="hp-section" aria-label="Browse by category">
        <div className="hp-section-header">
          <h2>Browse by Category</h2>
          {selectedCategory && (
            <button
              type="button"
              className="hp-link-btn"
              onClick={() => setSelectedCategory(null)}
            >
              Clear category
            </button>
          )}
        </div>

        <div className="hp-category-strip">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`hp-cat-item ${isActive ? 'active' : ''}`}
                onClick={() => setSelectedCategory(isActive ? null : cat.id)}
                aria-pressed={isActive}
              >
                <span className="hp-cat-circle">
                  <CategoryCircleIcon name={cat.name} />
                </span>
                <span className="hp-cat-name">{cat.name}</span>
              </button>
            );
          })}
          {categories.length === 0 && (
            <p className="hp-muted">No categories available yet.</p>
          )}
        </div>
      </section>

      {/* 3. Spice Level & Region Filter Bar */}
      <section className="hp-filter-bar" aria-label="Filter recipes">
        <div className="hp-spice-group">
          <span className="hp-filter-label">Spice Level:</span>
          <div className="hp-spice-pills" role="group" aria-label="Spice level filter">
            {SPICE_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                className={`hp-spice-pill ${selectedSpice === opt.value ? 'active' : ''}`}
                onClick={() => setSelectedSpice(opt.value)}
                aria-pressed={selectedSpice === opt.value}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="hp-region-group">
          <label htmlFor="hp-region-select" className="hp-filter-label">
            Region:
          </label>
          <select
            id="hp-region-select"
            className="hp-region-select"
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
          >
            {REGION_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 4. Recipe of the Day & Popular Recipes Grid */}
      <section className="hp-section" aria-label="Recipes feed">
        <div className="hp-section-header">
          <div>
            <h2>
              {hasActiveFilters ? 'Matching Recipes' : 'Recipe of the Day & Popular Dishes'}
            </h2>
            {!loading && !error && (
              <p className="hp-results-count">
                {recipes.length} {recipes.length === 1 ? 'recipe' : 'recipes'} found
              </p>
            )}
          </div>

          <button type="button" className="hp-view-all-btn" onClick={handleResetFilters}>
            View All →
          </button>
        </div>

        {error && (
          <div className="hp-state-box hp-error-box" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                fetchRecipes({
                  search: activeSearch,
                  category: selectedCategory,
                  spice: selectedSpice,
                  region: selectedRegion,
                })
              }
            >
              Try Again
            </button>
          </div>
        )}

        {loading && (
          <div className="hp-state-box" aria-live="polite">
            <div className="hp-spinner" aria-hidden="true" />
            <p>Loading authentic Sri Lankan recipes...</p>
          </div>
        )}

        {!loading && !error && recipes.length === 0 && (
          <div className="hp-state-box hp-empty-box">
            <span className="hp-empty-icon" aria-hidden="true">🍲</span>
            <h3>No recipes found</h3>
            <p>
              {hasActiveFilters
                ? 'Try adjusting your search keywords, category, spice level, or region filters.'
                : 'No recipes have been shared yet. Be the first to add an authentic Sri Lankan recipe!'}
            </p>
            <div className="hp-empty-actions">
              {hasActiveFilters && (
                <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
                  Reset Filters
                </button>
              )}
              <Link to="/recipes/new" className="btn btn-primary btn-sm">
                Add Recipe
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && recipes.length > 0 && (
          <div className="hp-showcase-grid">
            <div className="hp-featured-col">
              <FeaturedRecipeCard recipe={featuredRecipe} />
            </div>

            <div className="hp-popular-col">
              <div className="hp-recipe-grid">
                {gridRecipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
