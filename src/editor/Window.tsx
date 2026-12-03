import type { ReactNode } from "react";
import { GitBranch } from "lucide-react";
import { FONT_CODE, PALETTE } from "../theme";

export type WindowProps = {
  projectName?: string;
  branch?: string;
  width?: number;
  height?: number;
  children: ReactNode;
};

export const EditorWindow = ({
  projectName = "merry_rustmas",
  branch = "main",
  width = 1660,
  height = 940,
  children,
}: WindowProps) => {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 12,
        border: `1px solid ${PALETTE.border}`,
        backgroundColor: PALETTE.editor,
        boxShadow:
          "0 40px 100px rgba(0, 0, 0, 0.72), 0 12px 32px rgba(0, 0, 0, 0.45)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        fontFamily: FONT_CODE,
        color: PALETTE.text,
      }}
    >
      {/* Title bar */}
      <div
        style={{
          height: 44,
          backgroundColor: PALETTE.panel,
          borderBottom: `1px solid ${PALETTE.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 18px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9, width: 120 }}>
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              backgroundColor: "#E06C75",
              display: "inline-block",
            }}
          />
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              backgroundColor: "#E5C07B",
              display: "inline-block",
            }}
          />
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              backgroundColor: "#98C379",
              display: "inline-block",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 15,
            fontWeight: 500,
            color: PALETTE.text,
          }}
        >
          <span>{projectName}</span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 13,
              color: PALETTE.dim,
              backgroundColor: PALETTE.bg,
              border: `1px solid ${PALETTE.border}`,
              borderRadius: 6,
              padding: "2px 9px",
            }}
          >
            <GitBranch size={13} color={PALETTE.accent} />
            {branch}
          </span>
        </div>

        <div style={{ width: 120 }} />
      </div>

      {/* Main workspace body */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        {children}
      </div>
    </div>
  );
};
