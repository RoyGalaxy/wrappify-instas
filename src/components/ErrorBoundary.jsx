import React from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error) {
    if (this.props.onError) {
      this.props.onError(error);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section className="landing-frame">
        <VStack gap={6} hAlign="center" vAlign="center" paddingBlock={10}>
          <Card padding={6}>
            <VStack gap={4} maxWidth={520}>
              <HStack gap={2} vAlign="center">
                <span className="brand-mark" aria-hidden="true" />
                <Text weight="semibold">Wrappify-Insta</Text>
              </HStack>

              <VStack gap={2}>
                <Heading level={2}>Something went wrong</Heading>
                <Text color="secondary">
                  An unexpected error interrupted this view. Your archive stays local in your
                  browser and nothing was uploaded.
                </Text>
              </VStack>

              {this.state.errorMessage ? (
                <Code>{this.state.errorMessage}</Code>
              ) : null}

              <HStack gap={2} wrap="wrap">
                {this.props.onReset ? (
                  <Button
                    label="Return to start"
                    variant="primary"
                    onClick={this.handleReset}
                  />
                ) : null}
                <Button
                  label="Reload page"
                  variant={this.props.onReset ? 'secondary' : 'primary'}
                  onClick={this.handleReload}
                />
              </HStack>
            </VStack>
          </Card>
        </VStack>
      </section>
    );
  }
}
