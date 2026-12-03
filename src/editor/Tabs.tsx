import { FileCode2, FileText } from "lucide-react";
import { PALETTE } from "../theme";

export type EditorTab = {
  id: string;
  label: string;
  modified?: boolean;
  kind?: "rust" | "toml";
};

export type TabsProps = {
  tabs: EditorTab[];
  activeId: string;
};

export const Tabs = ({ tabs, activeId }: TabsProps) => {
  return (
    <div
      style={{
        height: 42,
        backgroundColor: PALETTE.panel,
        borderBottom: `1px solid ${PALETTE.border}`,
        display: "flex",
        alignItems: "stretch",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <div
            key={tab.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "0 18px",
              fontSize: 15,
              backgroundColor: isActive ? PALETTE.editor : PALETTE.panel,
              color: isActive ? "#FFFFFF" : PALETTE.dim,
              borderRight: `1px solid ${PALETTE.border}`,
              borderBottom: isActive
                ? `2px solid ${PALETTE.accent}`
                : "2px solid transparent",
              position: "relative",
            }}
          >
            {tab.kind === "toml" ? (
              <FileText size={15} color={PALETTE.type} />
            ) : (
              <FileCode2
                size={15}
                color={isActive ? PALETTE.rust : PALETTE.dim}
              />
            )}
            <span>{tab.label}</span>
            {tab.modified && (
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  backgroundColor: PALETTE.gold,
                  display: "inline-block",
                  marginLeft: 2,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
