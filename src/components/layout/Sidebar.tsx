import { CakeSlice, ChevronLeft, X } from "lucide-react";
import { NavLink } from "react-router";
import { navigationGroups } from "../../data/navigation";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  return (
    <>
      {isOpen && <button className="sidebar-backdrop" aria-label="Cerrar menú" onClick={onClose} />}

      <aside className={`app-sidebar ${isOpen ? "app-sidebar--open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <CakeSlice size={23} strokeWidth={1.8} />
          </div>
          <div className="brand-copy">
            <span className="brand-name">Minerqel's</span>
            <span className="brand-caption">DESSERT SHOP</span>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Cerrar navegación">
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-workspace">
          <span className="workspace-dot" />
          <span>Administración</span>
          <ChevronLeft className="workspace-chevron" size={15} />
        </div>

        <nav className="sidebar-navigation" aria-label="Navegación principal">
          {navigationGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-group-label">{group.label}</p>
              <div className="nav-group-items">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      onClick={onClose}
                      className={({ isActive }) => `nav-link ${isActive ? "nav-link--active" : ""}`}
                    >
                      <Icon size={18} strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help-card">
            <div className="help-card-icon"><CakeSlice size={17} /></div>
            <p className="help-card-title">Hecho para tu pastelería</p>
            <p className="help-card-copy">Organiza cada detalle de tu operación en un solo espacio.</p>
          </div>
          <div className="sidebar-version">MINERQEL'S · PANEL DE CONTROL</div>
        </div>
      </aside>
    </>
  );
}
