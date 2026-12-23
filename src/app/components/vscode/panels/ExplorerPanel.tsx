"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { VscChevronDown, VscChevronRight } from "react-icons/vsc";

import { fileTree } from "../../../data/portfolio";
import { cn } from "../../../lib/cn";
import FileIcon from "../FileIcon";
import { soundFx } from "@/app/lib/soundFx";

type ExplorerPanelProps = {
  onClose?: () => void;
};

export default function ExplorerPanel({ onClose }: ExplorerPanelProps) {
  const pathname = usePathname();
  const [sections, setSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    fileTree.forEach((section) => {
      initial[section.id] = section.isOpen;
    });
    return initial;
  });
  const activeLinkRef = useRef<HTMLAnchorElement>(null);

  const toggleSection = (id: string) => {
    soundFx.playClick();
    setSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    let activeSection: string | null = null;
    for (const section of fileTree) {
      if (
        section.items.some(
          (i) => pathname === i.href || (i.href !== "/" && pathname.startsWith(i.href))
        )
      ) {
        activeSection = section.id;
        break;
      }
    }
    if (activeSection) {
      setSections((prev) => ({ ...prev, [activeSection as string]: true }));
    }
  }, [pathname]);

  useEffect(() => {
    if (activeLinkRef.current) {
      activeLinkRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [pathname]);

  return (
    <div className="flex flex-col h-full overflow-hidden select-none text-[13px] font-sans">
      <div className="flex items-center px-3 py-1.5 text-[11px] font-semibold text-[var(--vscode-sideBar-foreground)] tracking-wider uppercase">
        <span className="truncate">Portfolio</span>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden custom-editor-scroll">
        {fileTree.map((section) => {
          const open = sections[section.id];
          return (
            <div key={section.id} className="mb-0.5">
              <button
                onClick={() => toggleSection(section.id)}
                className={cn(
                  "flex items-center w-full px-2 py-0.5 gap-1",
                  "text-[11px] font-semibold tracking-wider uppercase",
                  "text-[var(--vscode-text-secondary)]",
                  "hover:bg-[var(--vscode-list-hoverBackground)] hover:text-white transition-colors"
                )}
              >
                {open ? <VscChevronDown size={14} /> : <VscChevronRight size={14} />}
                <span className="truncate">{section.label}</span>
              </button>

              {open ? (
                <div>
                  {section.items.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/" && pathname.startsWith(item.href));
                    const filename = `${item.label}.${item.extension}`;
                    return (
                      <Link
                        key={item.id}
                        ref={isActive ? activeLinkRef : undefined}
                        href={item.href}
                        onClick={() => {
                          soundFx.playTabSwitch();
                          onClose?.();
                        }}
                        className={cn(
                          "flex items-center gap-2 py-[3px] pr-2 relative text-[13px] leading-5",
                          item.indent ? "pl-7" : "pl-5",
                          "text-[var(--vscode-sideBar-foreground)]",
                          "hover:bg-[var(--vscode-list-hoverBackground)] hover:text-white transition-colors",
                          isActive
                            ? "bg-[var(--vscode-list-activeSelectionBackground)] text-white font-medium"
                            : ""
                        )}
                      >
                        {item.indent && (
                          <span className="absolute left-[18px] top-0 bottom-0 w-[1px] bg-white/10" />
                        )}
                        <FileIcon filename={filename} size={15} />
                        <span className="truncate">{filename}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
