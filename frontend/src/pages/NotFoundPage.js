import React from 'react';

const NotFoundPage = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">404 - Page Not Found</h1>
      <div className="text-center py-12">
        <p className="text-gray-600">The page you're looking for doesn't exist.</p>
      </div>
    </div>
  );
};

export default NotFoundPage;