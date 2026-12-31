# Zealakit business requirements

[English](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md)

**Checkout:** unpublished `1.0.0-beta.13`. The agent surfaces and commands are in the [technical spec](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md).

## Who this is for

You are building a small product with an AI coding agent. You need the agent to reuse the same project facts, the same file layout, and a clear list of what still needs your review.

## The problem

Product facts get repeated in every session. The app, the guide, and the demo can drift apart after a rename. A later session then has to rediscover what was already decided and what is still unfinished.

## What Zealakit helps with

Zealakit supports the coding agent. A plugin, skill, or MCP connection lets the agent preview a change, wait for your approval, write the project, and check the result. The approved product facts and review records stay in the project, so a later session can ask what to do next.

You still decide the product, review screenshots and videos, and approve a release. Zealakit does not publish the product and does not choose a model for you.

## Example

A freelancer needs a local contact list. You approve one feature: `Export contacts to CSV`. Cloud sync stays proposed, so it stays out of the launch page and the guide.

You start from the Vite React template, add the export, and keep one brand color and voice. Then you prepare a short guide, a launch page, a real screenshot, and a short demo. A later session reads the same files and shows the next unfinished step. If you rename the export feature, the related outputs are marked for review.

The checked walkthrough is [Follow one feature](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.en-US.md).

## How you know it worked

| ID | You can | A passing check shows |
| --- | --- | --- |
| B1 | Get the same project structure on a fresh run | Two clean creates plan the same paths and dependencies. Adding the same recipe again keeps a manual edit. |
| B2 | Write the audience, terms, features, and brand once | Another folder with different facts stays separate. A new session can reopen one feature from the local files. |
| B3 | Ask for a capability and see why a recipe fits | One simple recipe and one guided recipe show the match, the rejected choice, and the remaining manual step. |
| B4 | Finish a working example | The example app builds, and the exported CSV matches the expected contacts. |
| B5 | Keep the guide, page, screenshot, and demo on the same feature name | Each output uses the released feature name. Renaming that feature marks the affected outputs. |
| B6 | See a short status and the next step | The summary stays within its size limit. An unfinished item names the blocker or the next action. |
| B7 | Keep the current install and workflow working | Core and pack installs still pass, and a report can separate passed, failed, and pending checks. |

These rows are the outcomes to check. They are not a record that beta.13 has already passed release acceptance.

## What stays outside Zealakit

You approve the product promise and the creative files. The coding agent, or you, implements the app and captures the screenshot and demo. Comparing the exported CSV with the expected contacts is a manual check. Publication, scheduling, and model hosting stay with you or the tool that runs the agent.
