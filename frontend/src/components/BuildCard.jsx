import React from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { addToCart } from '../store/cartSlice';

const FALLBACK_BUILD_IMAGE = 'https://via.placeholder.com/800x500?text=ArchiPC+Build';

const BuildCard = ({ build }) => {
  const dispatch = useDispatch();

  // 1. ЗАХИСТ: Якщо build undefined, повертаємо null, щоб сайт не падав
  if (!build) {
    return null; 
  }

  const handleAddToCart = () => {
    dispatch(addToCart({
      id: build._id || build.id,
      name: build.name || "Без назви",
      price: build.price || 0,
      image: build.image || ''
    }));
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 shadow-lg">
      {/* 2. ЗАХИСТ: Використовуємо опціональний ланцюжок build?.image */}
      <img 
        src={build?.image || FALLBACK_BUILD_IMAGE} 
        alt={build?.name || "PC Build"} 
        className="w-full h-40 object-cover rounded-md"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = FALLBACK_BUILD_IMAGE;
        }}
      />
      <div className="mt-4">
        <h3 className="text-white text-xl font-bold">{build?.name || "Комп'ютер ArchiPC"}</h3>
        <div className="flex justify-between items-center mt-4">
          <span className="text-green-400 font-bold">{build?.price || 0} грн</span>
          <div className="flex gap-2">
            <Link
              to={`/catalog/${build?.id}`}
              className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-md transition"
            >
              Деталі
            </Link>
            <button 
              onClick={handleAddToCart}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition"
            >
              В кошик
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuildCard;