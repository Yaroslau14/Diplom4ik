import React from 'react';
import { useDispatch } from 'react-redux';
import { addToCart } from '../store/cartSlice';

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
    alert(`${build.name} додано до кошика!`);
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 shadow-lg">
      {/* 2. ЗАХИСТ: Використовуємо опціональний ланцюжок build?.image */}
      <img 
        src={build?.image || 'https://via.placeholder.com/300x200?text=ArchiPC'} 
        alt={build?.name || "PC Build"} 
        className="w-full h-40 object-cover rounded-md"
      />
      <div className="mt-4">
        <h3 className="text-white text-xl font-bold">{build?.name || "Комп'ютер ArchiPC"}</h3>
        <div className="flex justify-between items-center mt-4">
          <span className="text-green-400 font-bold">{build?.price || 0} грн</span>
          <button 
            onClick={handleAddToCart}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition"
          >
            В кошик
          </button>
        </div>
      </div>
    </div>
  );
};

export default BuildCard;