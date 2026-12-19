
import React, { useEffect, useState } from "react";

import Popup from "@/Components/Popup/Popup";
import Icon from "@/Components/icons/Icon";

import "./AllServiceCategoriesModal.css";

const categories = [
  { name: "Web Development", icon: "Globe" },
  { name: "Mobile Development", icon: "Smartphone" },
  { name: "UI/UX Design", icon: "Palette" },
  { name: "Digital Marketing", icon: "Megaphone" },
  { name: "Content Writing", icon: "FileText" },
  { name: "SEO Optimization", icon: "Search" },
  { name: "Data & Analytics", icon: "ChartNoAxesCombined" },
  { name: "Customer Support", icon: "Headphones" },
  { name: "Finance & Accounting", icon: "IndianRupee" },
  { name: "Branding", icon: "Tag" },
];

export default function AllServiceCategoriesModal({
  open,
  onClose,
  onSelect,
  selectedCategory: initialCategory = "",
}) {
  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory
  );

  // Update selection whenever the modal opens.
  useEffect(() => {
    if (open) {
      const categoryExists = categories.some(
        (category) => category.name === initialCategory
      );

      setSelectedCategory(
        categoryExists ? initialCategory : "Digital Marketing"
      );
    }
  }, [open, initialCategory]);

  // Select a category.
  const handleCategoryClick = (categoryName) => {
    setSelectedCategory(categoryName);
  };

  // Confirm category selection.
  const handleSelect = () => {
    if (!selectedCategory) return;

    onSelect?.(selectedCategory);
  };

  return (
    <Popup
      open={open}
      onClose={onClose}
      cardClassName="service-categories-modal"
      bodyClassName="service-categories-modal-body"
      showCloseButton={true}
    >
      <div className="service-categories-content">

        {/* HEADER */}
        <div className="service-categories-header">
          <h2>All Service Categories</h2>

          <p>
            Select a category to post your quest or explore
            freelancers/agencies.
          </p>
        </div>

        {/* CATEGORY CHIPS */}
        <div className="service-categories-grid">
          {categories.map((category) => {
            const isSelected =
              selectedCategory === category.name;

            return (
              <button
                key={category.name}
                type="button"
                className={`service-category-chip ${
                  isSelected ? "selected" : ""
                }`}
                onClick={() =>
                  handleCategoryClick(category.name)
                }
                aria-pressed={isSelected}
              >
                <Icon
                  name={category.icon}
                  size={17}
                  className="tg-s-11guzd"
                />

                <span>{category.name}</span>
              </button>
            );
          })}
        </div>

        {/* FOOTER ACTIONS */}
        <div className="service-categories-footer">

          <button
            type="button"
            className="service-categories-cancel"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="button"
            className="service-categories-select"
            onClick={handleSelect}
            disabled={!selectedCategory}
          >
            Select Category
          </button>

        </div>
      </div>
    </Popup>
  );
}
