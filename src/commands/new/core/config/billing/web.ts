import prompts from "prompts";

import { getLabel, onCancel } from "~/utils";

import { App, BillingProvider, coreEnv } from "../definitions";

import type { BillingProvider as BillingProviderType } from "../definitions";

const DodoPaymentsEnvironment = {
  TEST_MODE: "test_mode",
  LIVE_MODE: "live_mode",
} as const;

const CreemEnvironment = {
  TEST: "test",
  PROD: "prod",
} as const;

const getBillingWebProvider = async (): Promise<{
  provider: BillingProviderType[typeof App.WEB];
}> => {
  return prompts(
    [
      {
        type: "select",
        choices: Object.values(BillingProvider[App.WEB]).map((provider) => ({
          title: getLabel(provider),
          value: provider,
        })),
        name: "provider",
        message: "What do you want to use for web billing?",
      },
    ],
    { onCancel },
  );
};

const getBillingWebProviderConfig = async (
  provider: BillingProviderType[typeof App.WEB],
  configuredEnv: Record<string, string>,
) => {
  switch (provider) {
    case BillingProvider[App.WEB].STRIPE:
      return prompts(
        [
          {
            type: "text",
            name: coreEnv.billing[App.WEB].stripe.secretKey,
            message: "Enter your Stripe secret key",
            initial: configuredEnv[coreEnv.billing[App.WEB].stripe.secretKey],
          },
          {
            type: "text",
            name: coreEnv.billing[App.WEB].stripe.webhookSecret,
            message: "Enter your Stripe webhook secret",
            initial:
              configuredEnv[coreEnv.billing[App.WEB].stripe.webhookSecret],
          },
        ],
        { onCancel },
      );
    case BillingProvider[App.WEB].POLAR:
      return prompts(
        [
          {
            type: "text",
            name: coreEnv.billing[App.WEB].polar.accessToken,
            message: "Enter your Polar access token",
            initial: configuredEnv[coreEnv.billing[App.WEB].polar.accessToken],
          },
          {
            type: "text",
            name: coreEnv.billing[App.WEB].polar.webhookSecret,
            message: "Enter your Polar webhook secret",
            initial:
              configuredEnv[coreEnv.billing[App.WEB].polar.webhookSecret],
          },
          {
            type: "text",
            name: coreEnv.billing[App.WEB].polar.organizationSlug,
            message: "Enter your Polar organization slug",
            initial:
              configuredEnv[coreEnv.billing[App.WEB].polar.organizationSlug],
          },
        ],
        { onCancel },
      );
    case BillingProvider[App.WEB].DODO_PAYMENTS:
      return prompts(
        [
          {
            type: "text",
            name: coreEnv.billing[App.WEB]["dodo-payments"].apiKey,
            message: "Enter your Dodo Payments API key",
            initial:
              configuredEnv[coreEnv.billing[App.WEB]["dodo-payments"].apiKey],
          },
          {
            type: "text",
            name: coreEnv.billing[App.WEB]["dodo-payments"].webhookKey,
            message: "Enter your Dodo Payments webhook key",
            initial:
              configuredEnv[
                coreEnv.billing[App.WEB]["dodo-payments"].webhookKey
              ],
          },
          {
            type: "select",
            name: coreEnv.billing[App.WEB]["dodo-payments"].environment,
            message: "Select your Dodo Payments environment",
            choices: Object.values(DodoPaymentsEnvironment).map(
              (environment) => ({
                title: getLabel(environment),
                value: environment,
              }),
            ),
            initial: (() => {
              const environments = Object.values(DodoPaymentsEnvironment);
              const configured =
                configuredEnv[
                  coreEnv.billing[App.WEB]["dodo-payments"].environment
                ];
              const index = environments.findIndex(
                (environment) => environment === configured,
              );

              return index >= 0 ? index : 0;
            })(),
          },
        ],
        { onCancel },
      );
    case BillingProvider[App.WEB].CREEM:
      return prompts(
        [
          {
            type: "text",
            name: coreEnv.billing[App.WEB].creem.apiKey,
            message: "Enter your Creem API key",
            initial: configuredEnv[coreEnv.billing[App.WEB].creem.apiKey],
          },
          {
            type: "text",
            name: coreEnv.billing[App.WEB].creem.webhookSecret,
            message: "Enter your Creem webhook secret",
            initial:
              configuredEnv[coreEnv.billing[App.WEB].creem.webhookSecret],
          },
          {
            type: "select",
            name: coreEnv.billing[App.WEB].creem.environment,
            message: "Select your Creem environment",
            choices: Object.values(CreemEnvironment).map((environment) => ({
              title: getLabel(environment),
              value: environment,
            })),
            initial: Math.max(
              Object.values(CreemEnvironment).findIndex(
                (environment) =>
                  environment ===
                  configuredEnv[coreEnv.billing[App.WEB].creem.environment],
              ),
              0,
            ),
          },
        ],
        { onCancel },
      );
    case BillingProvider[App.WEB].AUTUMN:
      return prompts(
        [
          {
            type: "text",
            name: coreEnv.billing[App.WEB].autumn.secretKey,
            message: "Enter your Autumn secret key",
            initial: configuredEnv[coreEnv.billing[App.WEB].autumn.secretKey],
          },
          {
            type: "text",
            name: coreEnv.billing[App.WEB].autumn.webhookSecret,
            message: "Enter your Autumn webhook secret",
            initial:
              configuredEnv[coreEnv.billing[App.WEB].autumn.webhookSecret],
          },
        ],
        { onCancel },
      );
  }
};

export const getBillingWebConfig = async (
  configuredEnv: Record<string, string>,
) => {
  const { provider } = await getBillingWebProvider();
  const env = await getBillingWebProviderConfig(provider, configuredEnv);

  return { provider, env };
};
