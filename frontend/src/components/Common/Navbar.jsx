import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./Navbar.module.css";
import SearchBar from "./SearchBar";

export default function Navbar() {
  return (
    <nav className={styles.navbar}>
      <div className={styles.left}>
        <Link to="/" className={styles.logo}>
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            className={styles.logoIcon}
          >
            <rect
              x="2"
              y="2"
              width="9"
              height="14"
              rx="2.5"
              fill="currentColor"
            />
            <rect
              x="13"
              y="2"
              width="9"
              height="9"
              rx="2.5"
              fill="currentColor"
              opacity="0.8"
            />
          </svg>
          <span className={styles.brandName}>TaskFlow</span>
        </Link>
        <Link to="/" className={styles.navBtn}>
          Home
        </Link>
      </div>

      <div className={styles.center}>
        <div className={styles.searchWrapper}>
          <SearchBar />
        </div>
      </div>

      <div className={styles.right}>
        <div className={styles.avatar}>AU</div>
      </div>
    </nav>
  );
}
