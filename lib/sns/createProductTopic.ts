import { Construct } from "constructs";
import * as sns from "aws-cdk-lib/aws-sns";
import * as subs from "aws-cdk-lib/aws-sns-subscriptions";

export interface NotificationTopicProps {
  email?: string;
  secondaryEmail?: string;
}

export class NotificationTopic extends Construct {
  public readonly topic: sns.Topic;

  constructor(scope: Construct, id: string, props: NotificationTopicProps = { email: 'dzukoefim@gmail.com', secondaryEmail: '' }) {
    super(scope, id);

    this.topic = new sns.Topic(this, "create-product-topic", {
      topicName: "createProductTopic",
      displayName: "Product creation notifications",
    });

    if (props?.email) {
      this.topic.addSubscription(new subs.EmailSubscription(props.email, {
        filterPolicy: {
          platform: sns.SubscriptionFilter.stringFilter({ denylist: ['Steam'] }),
        },
      }));
    }

    if (props?.secondaryEmail) {
      this.topic.addSubscription(new subs.EmailSubscription(props.secondaryEmail, {
        filterPolicy: {
          platform: sns.SubscriptionFilter.stringFilter({ allowlist: ['Steam'] }),
        },
      }));
    }
  }
}
