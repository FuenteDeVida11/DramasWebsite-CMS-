export const POR_ASIGNAR = "Por asignar";

function uniqueIds(ids) {
  if (!Array.isArray(ids)) {
    return [];
  }

  return [...new Set(ids.filter((id) => typeof id === "string" && id))];
}

function createMap(items, key = "id") {
  return new Map(
    (Array.isArray(items) ? items : [])
      .filter((item) => item && typeof item[key] === "string" && item[key])
      .map((item) => [item[key], item])
  );
}

function assignmentKey(dramaId, roleId) {
  return `${dramaId || ""}::${roleId || ""}`;
}

function createAssignmentMap(assignments) {
  return new Map(
    (Array.isArray(assignments) ? assignments : [])
      .filter((item) => item && item.dramaId && item.roleId)
      .map((item) => [assignmentKey(item.dramaId, item.roleId), item])
  );
}

function createContext(data) {
  return {
    participantsById: createMap(data?.participants),
    rolesById: createMap(data?.roles),
    assignmentsByKey: createAssignmentMap(data?.assignments)
  };
}

function assignedParticipantIds(context, dramaId, roleId) {
  const assignment = context.assignmentsByKey.get(assignmentKey(dramaId, roleId));
  return Array.isArray(assignment?.participantIds)
    ? assignment.participantIds.map((id) => (typeof id === "string" ? id : ""))
    : [];
}

function roleName(context, roleId) {
  const name = context.rolesById.get(roleId)?.name;
  return typeof name === "string" && name.trim() ? name.trim() : POR_ASIGNAR;
}

function markerName(context, dramaId, roleId) {
  if (!context.rolesById.has(roleId)) {
    return POR_ASIGNAR;
  }

  return resolvedRoleSlots(context, dramaId, roleId)
    .map((slot) => slot.label)
    .join(", ");
}

function replaceRoleMarkers(text, context, dramaId) {
  if (typeof text !== "string") {
    return "";
  }

  return text.replace(/\{papel:([^}]+)\}/g, (_, roleId) =>
    markerName(context, dramaId, roleId.trim())
  );
}

function personCount(role) {
  const value = Number(role?.personCount);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

function dramaRoles(context, dramaId) {
  return [...context.rolesById.values()].filter((role) => role.dramaId === dramaId);
}

function roleStartNumber(context, dramaId, roleId) {
  let next = 1;

  for (const role of dramaRoles(context, dramaId)) {
    if (role.id === roleId) {
      return next;
    }
    next += personCount(role);
  }

  return next;
}

function resolvedRoleSlots(context, dramaId, roleId) {
  const role = context.rolesById.get(roleId);
  if (!role) {
    return [];
  }

  const start = roleStartNumber(context, dramaId, roleId);
  const participantIds = assignedParticipantIds(context, dramaId, roleId);

  return Array.from({ length: personCount(role) }, (_, index) => {
    const participantId = participantIds[index] || "";
    const participantName = context.participantsById.get(participantId)?.name?.trim();
    const genericLabel = `Participante ${start + index}`;

    return {
      index,
      participantId,
      number: start + index,
      label: participantName || genericLabel,
      isAssigned: Boolean(participantName)
    };
  });
}

export function resolveDramaCast(dramaId, data) {
  const context = createContext(data);

  return dramaRoles(context, dramaId).flatMap((role) =>
    resolvedRoleSlots(context, dramaId, role.id).map((slot) => ({
      ...slot,
      roleId: role.id,
      roleName: role.name || POR_ASIGNAR
    }))
  );
}

export function resolveRoleAssignment(dramaId, roleId, data) {
  const context = createContext(data);
  const role = context.rolesById.get(roleId);
  const slots = resolvedRoleSlots(context, dramaId, roleId);
  const participantIds = uniqueIds(
    slots.map((slot) => slot.participantId).filter(Boolean)
  );

  if (!role) {
    return {
      roleId,
      roleName: POR_ASIGNAR,
      participantIds,
      participantNames: [],
      slots: [],
      label: POR_ASIGNAR
    };
  }

  const name = roleName(context, roleId);

  return {
    roleId,
    roleName: name,
    participantIds,
    participantNames: slots.map((slot) => slot.label),
    slots,
    label: `${slots.map((slot) => slot.label).join(", ")} (${name})`
  };
}

export function resolveDialogueBlock(dialogue, block, data) {
  const roleId = typeof block?.roleId === "string" ? block.roleId : "";
  const roleIds = Array.isArray(block?.roleIds)
    ? uniqueIds(block.roleIds)
    : roleId
      ? [roleId]
      : [];
  const context = createContext(data);
  const assignments = roleIds.map((id) =>
    resolveRoleAssignment(dialogue?.dramaId, id, data)
  );
  const participantIds = uniqueIds(
    assignments.flatMap((assignment) => assignment.participantIds)
  );
  const label = !roleIds.length
    ? ""
    : roleIds.length > 1
      ? `Todos juntos${
          assignments.some((assignment) => assignment.slots.length)
            ? ` (${assignments.flatMap((assignment) => assignment.slots).map((slot) => slot.label).join(", ")})`
            : ""
        }`
      : assignments[0].label;

  return {
    id: block?.id || "",
    type: roleIds.length ? "dialogue" : "stage-direction",
    roleId: roleId || null,
    roleIds,
    participantIds,
    speaker: label,
    text: replaceRoleMarkers(block?.text, context, dialogue?.dramaId)
  };
}

export function resolveDialogues(data) {
  return (Array.isArray(data?.dialogues) ? data.dialogues : []).map((dialogue) => ({
    ...dialogue,
    blocks: (Array.isArray(dialogue.blocks) ? dialogue.blocks : []).map((block) =>
      resolveDialogueBlock(dialogue, block, data)
    )
  }));
}

export function participantRoleSummaries(participantId, data) {
  const context = createContext(data);

  return (Array.isArray(data?.roles) ? data.roles : [])
    .filter((role) =>
      assignedParticipantIds(context, role.dramaId, role.id).includes(participantId)
    )
    .map((role) => ({
      dramaId: role.dramaId,
      roleId: role.id,
      roleName: role.name || POR_ASIGNAR
    }));
}
