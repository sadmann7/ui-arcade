"use client";

import type * as React from "react";

import {
  Toast,
  ToastAction,
  ToastClose,
  type ToastData,
  ToastTitle,
} from "@ui-sdk/react/toast";

import type { Message } from "@/lib/toast-rhythm/messages";
import type { Note } from "@/lib/toast-rhythm/song";

export interface NoteData {
  note: Note;
  message: Message;
}

const appColors: Record<string, string> = {
  Calendar: "#ff6b5e",
  Mail: "#4da3ff",
  Chat: "#a37bff",
  Files: "#3fcf8e",
  Deploy: "#f5f5f5",
  Promo: "#ffb547",
  System: "#8b93a7",
};

interface NoteToastProps {
  item: ToastData<React.ReactNode>;
  onToast: (id: string, element: HTMLElement | null) => void;
  onBar: (id: string, element: HTMLElement | null) => void;
}

export function NoteToast({ item, onToast, onBar }: NoteToastProps) {
  const { note, message } = item.data as NoteData;
  const isAction = note.kind === "action";

  return (
    <Toast
      ref={(element: HTMLLIElement | null) => {
        onToast(note.id, element);
        return () => onToast(note.id, null);
      }}
      data-kind={note.kind}
      className="toast-rhythm-note"
    >
      <span
        aria-hidden="true"
        className="toast-rhythm-icon"
        style={{ backgroundColor: appColors[message.app] ?? "#8b93a7" }}
      >
        {message.app.charAt(0)}
      </span>
      <div className="min-w-0 flex-1">
        <p
          aria-hidden="true"
          className="flex items-center gap-1.5 text-[11px] leading-4 font-medium tracking-[0.04em] text-white/55 uppercase"
        >
          {message.app}
          <span className="text-white/35">· now</span>
        </p>
        <ToastTitle className="truncate text-[14px] leading-5 font-semibold text-white sm:text-[15px]" />
      </div>
      {isAction ? (
        <ToastAction className="toast-rhythm-button" data-kind="action" />
      ) : (
        <ToastClose className="toast-rhythm-button" data-kind="swipe">
          Dismiss
          <span aria-hidden="true" className="toast-rhythm-chevron">
            ›
          </span>
        </ToastClose>
      )}
      <span aria-hidden="true" className="toast-rhythm-track">
        <span
          ref={(element) => {
            onBar(note.id, element);
            return () => onBar(note.id, null);
          }}
          className="toast-rhythm-bar"
        />
      </span>
    </Toast>
  );
}
