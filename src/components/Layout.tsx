import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'nav-link active' : 'nav-link';
}

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-dark site-navbar">
        <div className="container">
          <Link className="navbar-brand" to="/">
            IskoRate
          </Link>
          <button
            className="navbar-toggler"
            type="button"
            aria-controls="mainNav"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div className={`collapse navbar-collapse${menuOpen ? ' show' : ''}`} id="mainNav">
            <ul className="navbar-nav ms-auto">
              <li className="nav-item">
                <NavLink className={navClass} to="/" end>
                  Search
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/add-professor">
                  Add a professor
                </NavLink>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <main className="container py-4 py-lg-5">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container d-flex flex-column flex-sm-row justify-content-between gap-2 py-4 small">
          <span>IskoRate. A project for PUP students.</span>
          <span>
            <Link to="/add-professor">Add a professor</Link>
          </span>
        </div>
      </footer>
    </>
  );
}
