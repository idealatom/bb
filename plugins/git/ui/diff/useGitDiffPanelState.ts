import { useCallback, useEffect, useMemo, useState } from "react";
import type { GitDiffSelectionOption } from "./GitDiffToolbar.js";
import {
  ALL_GIT_DIFF_SELECTION,
  buildGitDiffSelectionOptions,
  buildGitDiffTarget,
  shouldResetSelectedGitDiffSelection,
  type GitDiffSelectionValue,
} from "./gitDiffPanelHelpers.js";
import type { WorkspaceStatus } from "../../contract.js";

interface UseGitDiffPanelStateParams {
  environmentId: string | null;
  requestedMergeBaseBranch: string | undefined;
  workspaceStatus: WorkspaceStatus | undefined;
  pendingScrollPath: string | null;
  pendingCommitSha: string | null;
  pendingSequence: number | null;
  onClearPendingIntent: () => void;
}

export function useGitDiffPanelState({
  environmentId,
  requestedMergeBaseBranch,
  workspaceStatus,
  pendingScrollPath,
  pendingCommitSha,
  pendingSequence,
  onClearPendingIntent,
}: UseGitDiffPanelStateParams) {
  const [selection, setSelection] = useState<{
    value: string;
    explicitCommit: boolean;
  } | null>(null);
  const selectedGitDiffSelection: GitDiffSelectionValue =
    selection?.value ?? null;
  const [gitDiffFileFilter, setGitDiffFileFilter] = useState<string | null>(
    null,
  );

  const gitDiffTarget = useMemo(
    () =>
      buildGitDiffTarget(selectedGitDiffSelection, requestedMergeBaseBranch),
    [requestedMergeBaseBranch, selectedGitDiffSelection],
  );

  useEffect(() => {
    setSelection(null);
    setGitDiffFileFilter(null);
  }, [environmentId]);

  useEffect(() => {
    if (pendingScrollPath) {
      setSelection(null);
      setGitDiffFileFilter(null);
    }
  }, [pendingScrollPath, pendingSequence]);

  useEffect(() => {
    if (pendingCommitSha) {
      setSelection({ value: pendingCommitSha, explicitCommit: true });
      setGitDiffFileFilter(null);
      onClearPendingIntent();
    }
  }, [onClearPendingIntent, pendingCommitSha, pendingSequence]);

  const hasUncommittedChanges =
    (workspaceStatus?.workingTree.fileCount ?? 0) > 0;
  const statusCommits = workspaceStatus?.mergeBase?.commits;

  useEffect(() => {
    if (
      workspaceStatus !== undefined &&
      !selection?.explicitCommit &&
      shouldResetSelectedGitDiffSelection(
        selectedGitDiffSelection,
        statusCommits ?? [],
        { hasUncommittedChanges },
      )
    ) {
      setSelection(null);
    }
  }, [
    hasUncommittedChanges,
    selection,
    selectedGitDiffSelection,
    statusCommits,
    workspaceStatus,
  ]);

  const diffCommits = useMemo(() => statusCommits ?? [], [statusCommits]);
  const gitDiffSelectValue = selectedGitDiffSelection ?? ALL_GIT_DIFF_SELECTION;
  const gitDiffSelectOptions: GitDiffSelectionOption[] = useMemo(() => {
    const options = buildGitDiffSelectionOptions(diffCommits, {
      hasUncommittedChanges,
    });
    if (
      selection?.explicitCommit &&
      !options.some(({ value }) => value === selection.value)
    ) {
      options.push({
        value: selection.value,
        monoPrefix: selection.value.slice(0, 9),
        label: "Commit",
      });
    }
    return options;
  }, [diffCommits, hasUncommittedChanges, selection]);

  const onGitDiffSelectionChange = useCallback((value: string) => {
    setSelection((current) => {
      if (value === current?.value) return current;
      return value === ALL_GIT_DIFF_SELECTION
        ? null
        : { value, explicitCommit: false };
    });
  }, []);

  return {
    gitDiffFileFilter,
    gitDiffTarget,
    gitDiffSelectOptions,
    gitDiffSelectValue,
    onGitDiffSelectionChange,
    setGitDiffFileFilter,
  };
}
