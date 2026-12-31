import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './RecipeCard.css';

const SPICE_META = {
  mild: { label: 'Mild', tone: 'mild' },
  medium: { label: 'Medium', tone: 'medium' },
  spicy: { label: 'Spicy', tone: 'spicy' },
  extra_spicy: { label: 'Extra Spicy', tone: 'extra-spicy' },
};

export function formatSpiceLabel(spiceLevel) {
  return SPICE_META[spiceLevel]?.label || 'Medium';
}

export function getSpiceTone(spiceLevel) {
  return SPICE_META[spiceLevel]?.tone || 'medium';
}

export default function RecipeCard({ recipe }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [recipe?.image]);

  if (!recipe) {
    return null;
  }

  const rating =
    recipe.avg_rating !== undefined && recipe.avg_rating !== null
      ? Number(recipe.avg_rating).toFixed(1)
      : '0.0';
  const commentCount = recipe.comment_count ?? 0;
  const prepTime = recipe.prep_time_minutes ?? '-';
  const categoryName = recipe.category_name || recipe.category?.name || '';
  const authorName = recipe.author_name || 'Community Chef';
  const spiceLabel = formatSpiceLabel(recipe.spice_level);
  const spiceTone = getSpiceTone(recipe.spice_level);

  return (
    <Link to={`/recipes/${recipe.id}`} className="rc-card">
      <div className="rc-media">
        {recipe.image && !imgFailed ? (
          <img
            src={recipe.image}
            alt={recipe.title}
            className="rc-image"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="rc-fallback" aria-hidden="true">
            <span>🍛</span>
          </div>
        )}

        {categoryName && <span className="rc-category-badge">{categoryName}</span>}
        <span className={`rc-spice-badge rc-spice-${spiceTone}`}>
          {spiceLabel}
        </span>
      </div>

      <div className="rc-body">
        <h3 className="rc-title">{recipe.title}</h3>

        <div className="rc-meta-row">
          <span className="rc-rating">
            <span className="rc-star" aria-hidden="true">★</span> {rating}
            {commentCount > 0 && (
              <span className="rc-review-count"> ({commentCount})</span>
            )}
          </span>
          <span className="rc-dot" aria-hidden="true">•</span>
          <span className="rc-time">{prepTime} min prep</span>
        </div>

        <div className="rc-footer">
          <span className="rc-author">By {authorName}</span>
          {recipe.region && <span className="rc-region">{recipe.region}</span>}
        </div>
      </div>
    </Link>
  );
}
