"use client";

import {
  Toast,
  ToastAction,
  ToastClose,
  type ToastData,
  ToastDescription,
  ToastTitle,
} from "@ui-sdk/react/toast";
import * as React from "react";

import type { Message } from "@/lib/toast-rhythm/messages";
import type { Note, NoteKind } from "@/lib/toast-rhythm/song";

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
  onPress: (id: string, kind: NoteKind) => void;
}

const SWIPE_START = 24;

export function NoteToast({ item, onToast, onBar, onPress }: NoteToastProps) {
  const { note, message } = item.data as NoteData;
  const isAction = note.kind === "action";
  const dragRef = React.useRef<{ id: number; x: number; y: number } | null>(
    null,
  );

  function onPointerDown(event: React.PointerEvent<HTMLLIElement>) {
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  }

  function onPointerMove(event: React.PointerEvent<HTMLLIElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (dx < SWIPE_START && dy > -SWIPE_START) return;
    dragRef.current = null;
    onPress(note.id, "swipe");
  }

  function onPointerEnd() {
    dragRef.current = null;
  }

  return (
    <Toast
      ref={(element: HTMLLIElement | null) => {
        onToast(note.id, element);
        return () => onToast(note.id, null);
      }}
      data-kind={note.kind}
      className="toast-rhythm-note"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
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
        <ToastDescription className="sr-only" />
      </div>
      {isAction ? (
        <ToastAction
          className="toast-rhythm-button"
          data-kind="action"
          onPointerDown={() => onPress(note.id, "action")}
        />
      ) : (
        <ToastClose
          className="toast-rhythm-button"
          data-kind="swipe"
          onPointerDown={() => onPress(note.id, "swipe")}
        >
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
