import React, { useEffect, useState } from 'react';
import ProductCard from './ProductCard';
import { useAuth } from '../../context/AuthContext';
import { wishlistAPI } from '../../services/api';

const ProductGrid = ({ products, loading }) => {
  const { isAuthenticated } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState([]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      setFavoriteIds([]);
      return () => { active = false; };
    }
    wishlistAPI.getWishlist()
      .then(({ data }) => {
        if (active) setFavoriteIds(data.map((item) => item.product_id));
      })
      .catch((error) => console.warn('Impossible de charger les favoris:', error));
    return () => { active = false; };
  }, [isAuthenticated]);

  const handleFavoriteChange = (productId, isFavorite) => {
    setFavoriteIds((current) => isFavorite
      ? (current.includes(productId) ? current : [...current, productId])
      : current.filter((id) => id !== productId));
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" /></div>;
  }
  if (!products || products.length === 0) {
    return <div className="text-center py-12"><p className="text-gray-400 text-lg">Aucun produit trouvé</p></div>;
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          animationDelay={Math.min(index * 55, 440)}
          priority={index < 4}
          isFavorite={favoriteIds.includes(product.id)}
          onFavoriteChange={handleFavoriteChange}
        />
      ))}
    </div>
  );
};

export default ProductGrid;
