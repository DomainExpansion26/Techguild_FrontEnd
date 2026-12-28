// [TechGuild Update: 13-10-2026] Create Party wizard — Step 1 "Party Details" (Figma "Party 1", node 193:5035)
import React, { useEffect, useRef, useState } from "react";
import { Cards, PrimaryButton, TextInput } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { PartyTextarea, charCounter, FieldHint } from "@/flows/shared/party/PartyUi";
import { profileApi } from "@/services/api/modules/profileApi";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import {
  validateDescription,
  validateName,
  validateTag,
} from "../partyValidators";
import "./partydetails.css";
import { COLORS } from "@/constants";

const { DETAILS, CATEGORIES, LIMITS } = APP_STRINGS.CREATE_PARTY;

export default function PartyDetailsStep({
  draft,
  update,
  errors,
  onContinue,
  onTagAvailabilityChange,
}) {
  const logoInputRef = useRef(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoError, setLogoError] = useState("");
  const [tagCheck, setTagCheck] = useState({ status: "idle", message: "" });

  useEffect(() => {
    if (!draft.logo) {
      setLogoPreview(null);
      return;
    }
    if (typeof draft.logo === "string") {
      setLogoPreview(draft.logo);
      return;
    }
    const objectUrl = URL.createObjectURL(draft.logo);
    setLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [draft.logo]);

  const logoName = typeof draft.logo === "object" && draft.logo?.name ? draft.logo.name : null;

  const nameError = errors.name || validateName(draft.name);
  const tagFormatError = validateTag(draft.tag);
  const tagError = errors.tag || tagFormatError;
  const descError = errors.description || validateDescription(draft.description);
  const rawTag = String(draft.tag || "").trim().replace(/^@/, "");

  useEffect(() => {
    if (!rawTag || tagFormatError) {
      setTagCheck({ status: "idle", message: "" });
      onTagAvailabilityChange?.(null);
      return undefined;
    }

    let active = true;
    setTagCheck({ status: "checking", message: "Checking party tag availability..." });
    onTagAvailabilityChange?.("checking");

    const timer = setTimeout(async () => {
      try {
        const res = await profileApi.checkSlug(rawTag);
        if (!active) return;
        const payload = res?.data ?? res;
        if (typeof payload?.available !== "boolean") {
          setTagCheck({ status: "idle", message: "" });
          onTagAvailabilityChange?.(null);
          return;
        }
        if (payload.available) {
          setTagCheck({ status: "success", message: `@${rawTag} is available` });
          onTagAvailabilityChange?.(true);
        } else {
          const alts = Array.isArray(payload.alternatives)
            ? payload.alternatives.filter(Boolean).slice(0, 2)
            : [];
          const msg = alts.length
            ? `@${rawTag} is already taken. Try ${alts.map((a) => `@${String(a).replace(/^@/, "")}`).join(" or ")}.`
            : `@${rawTag} is already taken.`;
          setTagCheck({ status: "error", message: msg });
          onTagAvailabilityChange?.(false);
        }
      } catch {
        if (!active) return;
        setTagCheck({ status: "idle", message: "" });
        onTagAvailabilityChange?.(null);
      }
    }, 450);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [rawTag, tagFormatError, onTagAvailabilityChange]);

  const handleLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError("");
    if (file.size > LIMITS.LOGO_MAX_MB * 1024 * 1024) {
      setLogoError(`Maximum file size: ${LIMITS.LOGO_MAX_MB}MB`);
      update("logo", null);
      return;
    }
    update("logo", file);
  };

  return (
    <div className="cp-fields">
      <div className="cp-fields__row cp-fields__row--2">
        <div className="cp-has-counter">
          <TextInput
            label={DETAILS.NAME_LABEL}
            name="party-name"
            required
            placeholder={DETAILS.NAME_PLACEHOLDER}
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
            maxLength={LIMITS.NAME_MAX}
            error={nameError}
            rightIcon={charCounter(draft.name, LIMITS.NAME_MAX)}
          />
          <FieldHint>{DETAILS.NAME_HINT}</FieldHint>
        </div>

        <div className="cp-has-counter">
          <TextInput
            label={DETAILS.TAG_LABEL}
            name="party-tag"
            required
            placeholder={DETAILS.TAG_PLACEHOLDER}
            value={draft.tag}
            onChange={(e) => update("tag", e.target.value)}
            maxLength={LIMITS.TAG_MAX}
            error={tagError}
            rightIcon={charCounter(draft.tag, LIMITS.TAG_MAX)}
          />
          <FieldHint
            status={
              tagError
                ? undefined
                : tagCheck.status === "success"
                  ? "success"
                  : tagCheck.status === "error"
                    ? "error"
                    : undefined
            }
          >
            {tagError ? DETAILS.TAG_HINT : tagCheck.message || DETAILS.TAG_HINT}
          </FieldHint>
        </div>
      </div>

      <div className="cp-desc-counter-wrap">
        <PartyTextarea
          label={DETAILS.DESCRIPTION_LABEL}
          name="party-description"
          required
          rows={3}
          max={LIMITS.DESCRIPTION_MAX}
          placeholder={DETAILS.DESCRIPTION_PLACEHOLDER}
          value={draft.description}
          onChange={(e) => update("description", e.target.value)}
          hint={DETAILS.DESCRIPTION_HINT}
          error={descError}
        />
      </div>

      <div className="cp-fieldset">
        <div className="cp-fieldset__label">
          {DETAILS.CATEGORY_LABEL}
          <span className="required-star">*</span>
        </div>
        <div className="cp-categories" role="group" aria-label={DETAILS.CATEGORY_LABEL}>
          {CATEGORIES.map((c) => {
            const selected = draft.categories.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                role="checkbox"
                aria-checked={selected}
                className={`cp-chip ${selected ? "is-selected" : ""}`}
                onClick={() =>
                  update("categories", (prev) =>
                    prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                  )
                }
              >
                <Icon
                  name={c.icon}
                  size={ICON_SIZES.MD}
                  color={selected ? "#103ca4" : "#667085"}
                  stroke={selected ? "#103ca4" : "#667085"}
                />
                {c.label}
              </button>
            );
          })}
        </div>
        <FieldHint status={errors.category ? "error" : undefined}>
          {errors.category || DETAILS.CATEGORY_HINT}
        </FieldHint>
      </div>

      <div className="cp-fieldset">
        <div className="cp-fieldset__label">{DETAILS.LOGO_LABEL}</div>
        <div className="cp-logo-row">
          <button
            type="button"
            className="cp-dropzone"
            onClick={() => logoInputRef.current?.click()}
            aria-label={DETAILS.LOGO_UPLOAD}
          >
            {logoPreview ? (
              <img src={logoPreview} alt="Party logo preview" className="cp-dropzone__preview" />
            ) : (
              <>
                <span className="cp-dropzone__icon">
                  <Icon name="Upload" size={ICON_SIZES.LG} color="#667085" stroke="#667085" />
                </span>
                <span className="cp-dropzone__title">
                  {logoName || DETAILS.LOGO_UPLOAD}
                </span>
                <span className="cp-dropzone__hint">{DETAILS.LOGO_FORMATS}</span>
              </>
            )}
          </button>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml"
            onChange={handleLogo}
            className="cp-visually-hidden"
          />

          <Cards
            variant="base"
            className="cp-guidelines"
            radius="md"
            bg="rgba(255,255,255,0.6)"
            border="1px solid #e7edf8"
            padding="20px"
          >
            <p className="cp-guidelines__title">{DETAILS.LOGO_GUIDELINES_TITLE}</p>
            <ul className="cp-guidelines__list">
              {DETAILS.LOGO_GUIDELINES.map((g) => (
                <li key={g}>
                  <Icon name="Check" size={ICON_SIZES.XS} color={COLORS.greenBright} stroke={COLORS.greenBright} strokeWidth={2.5} />
                  {g}
                </li>
              ))}
            </ul>
          </Cards>
        </div>
        {logoError && <span className="text-input-error-msg">{logoError}</span>}
      </div>

      {onContinue && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
          <PrimaryButton
            className="cp-footer__next"
            text={APP_STRINGS.CREATE_PARTY.ACTIONS.CONTINUE}
            icon={
              <Icon
                name="ArrowRight"
                size={ICON_SIZES.SM}
                color={COLORS.white}
                stroke={COLORS.white}
              />
            }
            iconPosition="right"
            onClick={onContinue}
          />
        </div>
      )}
    </div>
  );
}
