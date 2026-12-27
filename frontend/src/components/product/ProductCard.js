import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingCart, Heart, Share2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { wishlistAPI } from '../../services/api';
import { toast } from 'sonner';

const IMAGE_FALLBACK = '/product-placeholder.svg';

const ProductCard = ({ product, animationDelay = 0, priority = false, isFavorite: favoriteProp = false, onFavoriteChange }) => {
  const [heartPulse, setHeartPulse] = useState(false);
  const [isFavorite, setIsFavorite] = useState(favoriteProp);
  const [actionsVisible, setActionsVisible] = useState(false);
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();

  useEffect(() => setIsFavorite(favoriteProp), [favoriteProp]);

  useEffect(() => {
    const closeOtherCards = (event) => {
      if (event.detail?.productId !== product.id) setActionsVisible(false);
    };
    window.addEventListener('koffi-product-card-select', closeOtherCards);
    return () => window.removeEventListener('koffi-product-card-select', closeOtherCards);
  }, [product.id]);

  const handleProductImageClick = (event) => {
    const isTouchLayout = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    if (!isTouchLayout) return;
    event.preventDefault();
    event.stopPropagation();
    const nextVisible = !actionsVisible;
    setActionsVisible(nextVisible);
    if (nextVisible) {
      window.dispatchEvent(new CustomEvent('koffi-product-card-select', { detail: { productId: product.id } }));
    }
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (Number(product.stock) <= 0) { toast.error('Produit en rupture de stock'); return; }
    addToCart(product, 1);
  };

  const handleShareProduct = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const backendUrl = (process.env.REACT_APP_BACKEND_URL || '').replace(/\/$/, '');
    if (!backendUrl) {
      toast.error("Le partage du produit n'est pas configuré. Réessaie plus tard.");
      return;
    }
    const shareUrl = `${backendUrl}/share/products/${encodeURIComponent(product.id)}`;
    const shareData = {
      title: `${product.name} | KOFFI SHOP`,
      text: `${product.name} — Prix : $${Number(product.price || 0).toFixed(2)}. Découvrez cet article sur KOFFI SHOP :`,
      url: shareUrl,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Lien du produit copié. Colle-le dans WhatsApp pour afficher l'aperçu.");
      } else window.prompt("Copie le lien du produit :", shareUrl);
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Product link share failed:', error);
        toast.error("Impossible de partager ce produit. Réessaie.");
      }
    }
  };

  const handleAddToWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartPulse(true);
    window.setTimeout(() => setHeartPulse(false), 520);
    if (!isAuthenticated) {
      toast.error('Veuillez vous connecter');
      return;
    }
    try {
      if (isFavorite) {
        await wishlistAPI.removeFromWishlist(product.id);
        setIsFavorite(false);
        onFavoriteChange?.(product.id, false);
        toast.success('Retiré de vos favoris');
      } else {
        await wishlistAPI.addToWishlist(product.id);
        setIsFavorite(true);
        onFavoriteChange?.(product.id, true);
        toast.success('Ajouté aux favoris');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur');
    }
  };

  return (
    <div className="product-card product-card-enter bg-dark-light rounded-xl overflow-hidden group hover:shadow-glow transition" style={{ "--product-card-delay": `${animationDelay}ms` }} data-testid={`product-card-${product.id}`}>
      <div className="relative overflow-hidden aspect-square">
        <Link to={`/product/${product.id}`} onClick={handleProductImageClick} className="block w-full h-full" aria-label={`Voir ${product.name} et afficher les actions`}>
          <img
            src={product.images?.[0] || IMAGE_FALLBACK}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = IMAGE_FALLBACK; }}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
          />
        </Link>
        {product.discount_percentage > 0 && (
          <span className="absolute top-4 right-4 z-10 bg-primary text-dark font-bold px-3 py-1 rounded-full text-sm pointer-events-none">-{product.discount_percentage}%</span>
        )}
        {product.is_new && (
          <span className="absolute top-4 left-4 z-10 bg-white text-dark font-bold px-3 py-1 rounded-full text-sm pointer-events-none">NOUVEAU</span>
        )}
        <div className={`product-card-actions absolute inset-0 z-20 flex items-center justify-center gap-2 ${actionsVisible ? "product-card-actions--selected" : ""}`}>
          <button type="button" onClick={handleAddToCart} disabled={Number(product.stock) <= 0} aria-label="Ajouter au panier" title="Ajouter au panier" className="product-action-button bg-primary text-dark p-3 rounded-full hover:bg-primary-light transition disabled:opacity-50" data-testid={`add-to-cart-${product.id}`}>
            <ShoppingCart className="w-5 h-5" />
          </button>
          <button type="button" onClick={handleAddToWishlist} aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"} aria-pressed={isFavorite} title={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"} className={`product-action-button bg-white text-dark p-3 rounded-full hover:bg-gray-200 transition ${heartPulse ? "product-heart-pulse" : ""}`}>
            <Heart className={`w-5 h-5 ${isFavorite ? "fill-red-500 text-red-500" : ""} ${heartPulse ? "scale-110" : ""}`} />
          </button>
          <button type="button" onClick={handleShareProduct} aria-label="Partager cet article" title="Partager cet article" className="product-action-button bg-white text-dark p-3 rounded-full hover:bg-gray-200 transition">
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="p-4">
        <Link to={`/product/${product.id}`}>
          <h3 className="text-white font-semibold mb-2 line-clamp-1 group-hover:text-primary transition">{product.name}</h3>
        </Link>
        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 fill-primary text-primary" />
            <span className="text-white text-sm font-medium">{product.rating}</span>
          </div>
          <span className="text-gray-400 text-sm">({product.reviews_count})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="product-card-price text-primary font-bold text-base sm:text-xl">${Number(product.price || 0).toFixed(2)}</span>
          {product.compare_price > 0 && <span className="text-gray-400 text-xs sm:text-sm line-through">${Number(product.compare_price).toFixed(2)}</span>}
        </div>
        {product.stock < 10 && product.stock > 0 && <p className="text-orange-400 text-xs mt-2">Seulement {product.stock} en stock !</p>}
        {product.stock === 0 && <p className="text-red-400 text-xs mt-2">Rupture de stock</p>}
      </div>
    </div>
  );
};

export default ProductCard;
